import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { FiPaperclip, FiSend, FiX, FiRefreshCw } from "react-icons/fi";
import { apiError } from "../../../shared/api/http";
import { ATTACHMENT_ACCEPT, uploadAttachment, validateAttachment } from "../../attachments/api/attachments.api";
import { messagesApi } from "../api/messages.api";
import { ChatSocketError, useChatSocket } from "../hooks/useChatSocket";
import MessageBubble from "./MessageBubble";
import type { MessageSide } from "../types/messages.types";
import "../messages.css";
type Props = {
  ticketId: string;
  guestToken?: string | undefined;
  actor: string;
  side: MessageSide;
  onAccessRevoked: () => void;
};
type Pending = {
  id: string;
  body: string;
  file: File | null;
};
function newMessageId() {
  // randomUUID requires a secure origin; getRandomValues also supports HTTP dev hosts.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 15) | 64;
  bytes[8] = (bytes[8]! & 63) | 128;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
export default function TicketChat({ ticketId, actor, side, onAccessRevoked, guestToken }: Props) {
  const qc = useQueryClient();
  const [revoked, setRevoked] = useState(false);
  const [body, setBody] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<Pending | null>(null);
  const [readError, setReadError] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const sending = useRef<AbortController | null>(null);
  const stick = useRef(true);
  const scrollAnchor = useRef<{
    height: number;
    top: number;
  } | null>(null);
  const key = useMemo(() => ["messages", actor, ticketId] as const, [actor, ticketId]);
  const query = useInfiniteQuery({
    queryKey: key,
    queryFn: ({ pageParam, signal }) => messagesApi.list(ticketId, pageParam, signal, guestToken),
    initialPageParam: null as number | null,
    getNextPageParam: (last) => last.hasMore ? last.oldestSequence ?? undefined : undefined,
    enabled: !revoked,
    retry: false,
    gcTime: 0,
    staleTime: 0,
    refetchInterval: 10000,
    refetchOnWindowFocus: true,
  });
  const denied = revoked || (query.isError && ["FORBIDDEN", "TICKET_NOT_FOUND", "INVALID_SESSION", "INVALID_ANONYMOUS_SESSION", "CHAT_NOT_FOUND", "CHAT_FORBIDDEN"].includes(apiError(query.error).code));
  const messages = useMemo(() => {
    if (!query.data || query.isError || denied)
      return [];
    const unique = new Map(query.data.pages.flatMap((page) => page.items).map((item) => [item.id, item]));
    return Array.from(unique.values()).sort((a, b) => a.sequence - b.sequence);
  }, [query.data, query.isError, denied]);
  const canSend = !denied && !query.isError && query.data?.pages[0]?.canSend === true;
  function revoke() {
    setRevoked(true);
    sending.current?.abort();
    setPending(null);
    setBody("");
    setFile(null);
    void qc.cancelQueries({ queryKey: key });
    qc.removeQueries({ queryKey: key });
    onAccessRevoked();
  }
  const socket = useChatSocket(ticketId, {
    changed: () => { void qc.invalidateQueries({ queryKey: key }, { cancelRefetch: false }); },
    ticketChanged: () => { void qc.invalidateQueries({ queryKey: guestToken ? ["anonymous-ticket", ticketId] : ["tickets", actor] }); },
    revoked: revoke,
  }, !denied && !query.isError && query.isSuccess, guestToken);
  useEffect(() => () => sending.current?.abort(), []);
  useLayoutEffect(() => {
    const node = viewport.current;
    if (!node)
      return;
    if (scrollAnchor.current && !query.isFetchingNextPage) {
      node.scrollTop = scrollAnchor.current.top + node.scrollHeight - scrollAnchor.current.height;
      scrollAnchor.current = null;
    }
    else if (stick.current && !scrollAnchor.current) {
      node.scrollTop = node.scrollHeight;
    }
  }, [messages, query.isFetchingNextPage]);
  // A read receipt is recorded only for messages visible in the foreground chat.
  useEffect(() => {
    const node = viewport.current;
    if (!node || denied || query.isError || !messages.length)
      return;
    const unread = new Set(messages.filter((message) => message.senderType !== side && !message.readByMe && message.senderType !== "SYSTEM").map((message) => message.id));
    if (!unread.size)
      return;
    const controller = new AbortController();
    let timer: number | undefined;
    let active = false;
    const scan = () => {
      window.clearTimeout(timer);
      if (document.visibilityState !== "visible" || !document.hasFocus())
        return;
      timer = window.setTimeout(async () => {
        if (active || controller.signal.aborted || document.visibilityState !== "visible" || !document.hasFocus())
          return;
        const rect = node.getBoundingClientRect();
        const ids = Array.from(node.querySelectorAll<HTMLElement>("[data-message-id]"))
          .filter((element) => {
            const box = element.getBoundingClientRect();
            return unread.has(element.dataset.messageId ?? "") && box.bottom > Math.max(rect.top, 0) && box.top < Math.min(rect.bottom, window.innerHeight);
          })
          .map((element) => element.dataset.messageId!)
          .slice(0, 100);
        if (!ids.length)
          return;
        active = true;
        try {
          const result = await messagesApi.read(ticketId, ids, controller.signal, guestToken);
          ids.forEach((id) => unread.delete(id));
          if (!controller.signal.aborted) {
            setReadError(false);
            if (result.marked > 0) {
              void qc.invalidateQueries({ queryKey: key }, { cancelRefetch: false });
            }
          }
        }
        catch {
          if (!controller.signal.aborted)
            setReadError(true);
        }
        finally {
          active = false;
        }
      }, 350);
    };
    node.addEventListener("scroll", scan, { passive: true });
    document.addEventListener("scroll", scan, true);
    document.addEventListener("visibilitychange", scan);
    window.addEventListener("focus", scan);
    window.addEventListener("resize", scan);
    scan();
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      node.removeEventListener("scroll", scan);
      document.removeEventListener("scroll", scan, true);
      document.removeEventListener("visibilitychange", scan);
      window.removeEventListener("focus", scan);
      window.removeEventListener("resize", scan);
    };
  }, [messages, denied, query.isError, qc, ticketId, key, side, guestToken]);
  function loadEarlier() {
    if (!viewport.current || query.isFetching || !query.hasNextPage)
      return;
    scrollAnchor.current = { height: viewport.current.scrollHeight, top: viewport.current.scrollTop };
    stick.current = false;
    void query.fetchNextPage();
  }
  function selectFile(next: File | undefined) {
    if (!next || busy || pending)
      return;
    const validation = validateAttachment(next);
    setError(validation ?? "");
    if (!validation)
      setFile(next);
    if (fileInput.current)
      fileInput.current.value = "";
  }
  async function send(event?: FormEvent) {
    event?.preventDefault();
    if (!canSend || sending.current || (!body.trim() && !file && !pending))
      return;
    const task = pending ?? { id: newMessageId(), body: body.trim(), file };
    const controller = new AbortController();
    sending.current = controller;
    setPending(task);
    setBusy(true);
    setProgress(0);
    setError("");
    socket.stopTyping();
    try {
      const result = task.file
        ? await uploadAttachment(ticketId, task.file, task.body, task.id, setProgress, controller.signal, guestToken)
        : await socket.send({ clientMessageId: task.id, body: task.body }, controller.signal);
      if (controller.signal.aborted)
        return;
      stick.current = true;
      setBody("");
      setFile(null);
      setPending(null);
      // The server acknowledgement contains a verified message; refresh the cursor pages.
      if (result.message.ticketId === ticketId) {
        await qc.invalidateQueries({ queryKey: key });
        void qc.invalidateQueries({ queryKey: guestToken ? ["anonymous-ticket", ticketId] : ["tickets", actor] });
      }
    }
    catch (cause) {
      if (!controller.signal.aborted) {
        const failure = cause instanceof ChatSocketError ? cause : apiError(cause);
        setError(failure.message);
        // Retain the original UUID and payload on uncertain delivery; retry is idempotent.
      }
    }
    finally {
      if (sending.current === controller) {
        sending.current = null;
        if (!controller.signal.aborted)
          setBusy(false);
      }
    }
  }
  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send();
    }
  }
  if (denied)
    return <p className="nl-chat-error" role="alert">Доступ к переписке закрыт.</p>;
  return (<section className="nl-chat" aria-label="Переписка по обращению">
    <header className="nl-chat-header">
      <span className={`nl-chat-connection ${socket.online ? "is-online" : ""}`}>
        <i />
        {socket.online ? "Подключено" : "Обновление через REST"}
      </span>
      <button
        type="button"
        className="nl-chat-icon"
        aria-label="Обновить чат"
        disabled={query.isFetching}
        onClick={() => void query.refetch()}
      >
        <FiRefreshCw />
      </button>
    </header>
    {query.isPending && <p className="nl-chat-empty">Загрузка переписки…</p>}
    {query.isError && <p role="alert" className="nl-chat-error">
      {apiError(query.error).message}
    </p>}
    <div
      className="nl-chat-messages"
      ref={viewport}
      onScroll={(event) => {
        const element = event.currentTarget;
        stick.current = element.scrollHeight - element.scrollTop - element.clientHeight < 64;
      }}
    >
      {!query.isError && query.hasNextPage && (<button
        type="button"
        className="nl-chat-earlier"
        disabled={query.isFetching}
        onClick={loadEarlier}
      >
        {query.isFetchingNextPage ? "Загрузка…" : "Загрузить предыдущие сообщения"}
      </button>)}
      {!query.isPending && !query.isError && !messages.length && (<p className="nl-chat-empty">Сообщений пока нет.</p>)}
      {messages.map((message) => <MessageBubble
        key={message.id}
        message={message}
        guestToken={guestToken}
      />)}
    </div>
    <div className="nl-chat-typing" role="status">
      {socket.typing && "Собеседник печатает…"}
    </div>
    {readError && <small className="nl-chat-muted">Не удалось обновить отметки прочтения.</small>}
    {error && <p className="nl-chat-error" role="alert">
      {error}
    </p>}
    {canSend ? (<form className="nl-chat-composer" onSubmit={(event) => void send(event)}>
      {file && (<div className="nl-chat-selected">
        <FiPaperclip />
        <span>
          {file.name}
        </span>
        <button
          type="button"
          className="nl-chat-icon"
          aria-label="Убрать файл"
          disabled={busy || !!pending}
          onClick={() => setFile(null)}
        >
          <FiX />
        </button>
      </div>)}
      {busy && file && (<div className="nl-chat-upload" role="status">
        <progress max={100} value={progress} />
        <span>
          {progress === 100 ? "Проверка файла сервером…" : `Загрузка: ${progress}%`}
        </span>
      </div>)}
      <div className="nl-chat-compose-row">
        <input
          ref={fileInput}
          type="file"
          accept={ATTACHMENT_ACCEPT}
          hidden
          onChange={(event) => selectFile(event.target.files?.[0])}
        />
        <button
          type="button"
          className="nl-chat-icon"
          aria-label="Прикрепить файл (до 5 МиБ)"
          disabled={busy || !!pending}
          onClick={() => fileInput.current?.click()}
        >
          <FiPaperclip />
        </button>
        <textarea
          aria-label="Сообщение"
          placeholder="Напишите сообщение…"
          value={body}
          maxLength={8000}
          rows={2}
          disabled={busy || !!pending}
          onChange={(event) => {
            setBody(event.target.value);
            if (event.target.value.trim())
              socket.notifyTyping();
            else
              socket.stopTyping();
          }}
          onBlur={socket.stopTyping}
          onKeyDown={onKeyDown}
        />
        <button
          type="submit"
          className="nl-chat-send"
          aria-label={pending ? "Повторить отправку" : "Отправить"}
          disabled={busy || (!body.trim() && !file && !pending)}
        >
          {pending && !busy ? <FiRefreshCw /> : <FiSend />}
        </button>
      </div>
      {pending && !busy ? (<div className="nl-chat-retry">
        <small>Можно повторить отправку без дублирования. Отмена не отзывает уже доставленное сообщение.</small>
        <button
          type="button"
          onClick={() => {
            setPending(null);
            setBody("");
            setFile(null);
            setError("");
            void query.refetch();
          }}
        >Отменить повтор</button>
      </div>) : <small className="nl-chat-muted">Enter — отправить · Shift+Enter — новая строка · до 5 МиБ</small>}
    </form>) : !query.isPending && !query.isError && <p className="nl-chat-empty">Переписка доступна только для чтения.</p>}
  </section>);
}
