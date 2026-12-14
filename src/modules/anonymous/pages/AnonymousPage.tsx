import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiError } from "../../../shared/api/http";
import SmartTable from "../../../shared/ui/table/SmartTable";
import { Workspace, QueryState, PageNav, usePaging, dateText } from "../../../shared/ui/workspace/Workspace";
import { Brand } from "../../../layouts/AuthLayout";
import { categoriesApi } from "../../categories/api/categories.api";
import { typeLabels, statusLabels, type TicketType } from "../../tickets/types/tickets.types";
import TicketChat from "../../messages/components/TicketChat";
import { anonymousApi } from "../api/anonymous.api";
import type { AnonymousSession, CreateAnonymousResult } from "../types/anonymous.types";
const policyUrl = import.meta.env.VITE_ANONYMOUS_POLICY_URL?.trim();
const policyPublished = Boolean(policyUrl) || import.meta.env.DEV;
function GuestTicket({ session, leave }: {
  session: AnonymousSession;
  leave: () => void;
}) {
  const qc = useQueryClient();
  const paging = usePaging();
  const [tab, setTab] = useState<"chat" | "history">("chat");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const key = ["anonymous-ticket", session.ticketId];
  const query = useQuery({ queryKey: key, queryFn: ({ signal }) => anonymousApi.ticket(session, signal), gcTime: 0, refetchInterval: 8000 });
  const history = useQuery({
    queryKey: ["anonymous-history", session.ticketId, paging.page, paging.limit],
    queryFn: ({ signal }) => anonymousApi.history(session, paging.page, paging.limit, signal),
    enabled: tab === "history" && query.isSuccess,
    gcTime: 0
  });
  useEffect(() => {
    const expires = new Date(session.expiresAt).getTime();
    const timer = window.setTimeout(leave, Math.max(0, expires - Date.now()));
    return () => window.clearTimeout(timer);
  }, [session.expiresAt, leave]);
  useEffect(() => {
    if (query.isError && ["INVALID_ANONYMOUS_SESSION", "INVALID_SESSION"].includes(apiError(query.error).code))
      leave();
  }, [query.isError, query.error, leave]);
  async function action(value: "close" | "reopen") {
    if (!window.confirm(value === "close" ? "Закрыть обращение?" : "Открыть обращение повторно?"))
      return;
    setBusy(true);
    setError("");
    try {
      await anonymousApi.action(session, value);
      await qc.invalidateQueries({ queryKey: key });
      await qc.invalidateQueries({ queryKey: ["anonymous-history", session.ticketId] });
      await qc.invalidateQueries({ queryKey: ["messages", `guest:${session.ticketId}`] });
    }
    catch (cause) {
      setError(apiError(cause).message);
    }
    finally {
      setBusy(false);
    }
  }
  async function logout() {
    setBusy(true);
    try {
      await anonymousApi.logout(session);
      leave();
    }
    catch (cause) {
      setError(`${apiError(cause).message}. Можно закрыть доступ локально.`);
    }
    finally {
      setBusy(false);
    }
  }
  const ticket = query.isError ? undefined : query.data;
  return (<Workspace
    title="Анонимное обращение"
    actions={
      <>
        <button disabled={busy} onClick={() => void logout()}>Выйти из обращения</button>
        <button disabled={busy} onClick={leave}>Забыть сессию на устройстве</button>
      </>
    }
  >
    <QueryState
      pending={query.isPending}
      error={query.error}
      retry={() => void query.refetch()}
    />
    {error && <p className="nl-ws-error" role="alert">
      {error}
    </p>}
    {ticket && (<>
      <div className="nl-ws-card">
        <h2>
          {ticket.subject}
        </h2>
        <p className="nl-ws-muted">
          {statusLabels[ticket.status]} ·
          {ticket.category.name} ·
          {dateText(ticket.createdAt)}
        </p>
        <p className="nl-ws-prose">
          {ticket.description}
        </p>
        <div className="nl-ws-actions">
          {ticket.status === "RESOLVED" && <button disabled={busy} onClick={() => void action("close")}>Закрыть</button>}
          {(ticket.status === "RESOLVED" || ticket.status === "CLOSED") && <button disabled={busy} onClick={() => void action("reopen")}>Открыть снова</button>}
        </div>
      </div>
      <div className="nl-ws-tabs">
        <button aria-pressed={tab === "chat"} onClick={() => setTab("chat")}>Переписка</button>
        <button aria-pressed={tab === "history"} onClick={() => setTab("history")}>История</button>
      </div>
      {tab === "chat" ? (<TicketChat
        ticketId={session.ticketId}
        actor={`guest:${session.ticketId}`}
        guestToken={session.sessionToken}
        side="AUTHOR"
        onAccessRevoked={leave}
      />) : (<>
        <QueryState
          pending={history.isPending}
          error={history.error}
          retry={() => void history.refetch()}
        />
        {history.data && !history.isError && <>
          <SmartTable
            data={history.data.items}
            mode="basic"
            columns={[
              { field: "createdAt", header: "Дата", render: row => dateText(row.createdAt) },
              { field: "fromStatus", header: "Было", render: row => row.fromStatus ? statusLabels[row.fromStatus] : "—" },
              { field: "toStatus", header: "Стало", render: row => row.toStatus ? statusLabels[row.toStatus] : "—" },
              { field: "toPriority", header: "Приоритет" },
            ]}
          />
          <PageNav
            data={history.data}
            paging={paging}
            busy={history.isFetching}
          />
        </>}
      </>)}
    </>)}
  </Workspace>);
}
export default function AnonymousPage() {
  const qc = useQueryClient();
  const [mode, setMode] = useState<"create" | "recover">("create");
  const [session, setSession] = useState<AnonymousSession | null>(null);
  const [created, setCreated] = useState<CreateAnonymousResult | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const policy = useQuery({
    queryKey: ["anonymous-policy"],
    queryFn: ({ signal }) => anonymousApi.policy(signal),
    enabled: !session && !created && mode === "create"
  });
  const categories = useQuery({
    queryKey: ["anonymous-categories"],
    queryFn: ({ signal }) => categoriesApi.available(signal),
    enabled: !session && !created && mode === "create"
  });
  function leave() {
    setSession(null);
    setCreated(null);
    setMode("recover");
    qc.removeQueries({ queryKey: ["anonymous-ticket"] });
    qc.removeQueries({ queryKey: ["anonymous-history"] });
    if (session)
      qc.removeQueries({ queryKey: ["messages", `guest:${session.ticketId}`] });
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      if (mode === "recover") {
        setSession(await anonymousApi.recover(String(form.get("ticketId")).trim(), String(form.get("secret")).trim()));
      }
      else {
        if (!policyPublished || !policy.data || !form.has("accepted"))
          return;
        setCreated(await anonymousApi.create({
          categoryId: String(form.get("categoryId")),
          type: String(form.get("type")) as TicketType,
          subject: String(form.get("subject")).trim(),
          description: String(form.get("description")).trim(),
          urgentRequested: form.has("urgent"),
          policyVersion: policy.data.policyVersion,
          policyAccepted: true,
        }));
        setSaved(false);
      }
    }
    catch (cause) {
      setError(apiError(cause).message);
      if (apiError(cause).code === "POLICY_VERSION_CHANGED")
        void policy.refetch();
    }
    finally {
      setBusy(false);
    }
  }
  return (<main className="nl-guest-shell">
    <header className="nl-guest-top">
      <Brand />
      <Link to="/login">Личный кабинет</Link>
    </header>
    {session ? <GuestTicket session={session} leave={leave} /> : created ? (<Workspace title="Обращение создано">
      <div className="nl-ws-card nl-ws-form">
        <p>Сохраните оба значения в безопасном месте. Без них восстановить доступ невозможно. Секрет показывается один раз.</p>
        <label>Номер обращения
          <code className="nl-ws-secret">
            {created.ticket.id}
          </code>
        </label>
        <label>Секрет восстановления
          <code className="nl-ws-secret">
            {created.recoverySecret}
          </code>
        </label>
        <label className="nl-ws-check">
          <input
            type="checkbox"
            checked={saved}
            onChange={e => setSaved(e.target.checked)}
          />Я сохранил(а) номер и секрет
        </label>
        <button
          className="nl-ws-primary"
          disabled={!saved}
          onClick={() => {
            setSession({
              ticketId: created.ticket.id,
              sessionToken: created.sessionToken,
              expiresAt: created.expiresAt,
              expiresIn: created.expiresIn
            });
            setCreated(null);
          }}
        >Открыть обращение</button>
      </div>
    </Workspace>) : (<Workspace title="Анонимная поддержка">
      <p className="nl-ws-muted">Без регистрации и привязки к личному аккаунту. Не указывайте сведения, по которым вас можно идентифицировать. При непосредственной опасности обратитесь в экстренные службы.</p>
      <div className="nl-ws-tabs">
        <button
          disabled={busy}
          aria-pressed={mode === "create"}
          onClick={() => {
            setMode("create");
            setError("");
          }}
        >Новое обращение</button>
        <button
          disabled={busy}
          aria-pressed={mode === "recover"}
          onClick={() => {
            setMode("recover");
            setError("");
          }}
        >Восстановить доступ</button>
      </div>
      <form
        key={mode}
        className="nl-ws-card nl-ws-form"
        onSubmit={event => void submit(event)}
      >
        {mode === "create" ? (<>
          <QueryState
            pending={policy.isPending || categories.isPending}
            error={policy.error ?? categories.error}
            retry={() => {
              void policy.refetch();
              void categories.refetch();
            }}
          />
          <label>Категория
            <select
              name="categoryId"
              required
              defaultValue=""
            >
              <option value="" disabled>Выберите категорию</option>
              {categories.data?.map(row => <option key={row.id} value={row.id}>
                {row.name}
              </option>)}
            </select>
          </label>
          <label>Тип
            <select name="type" defaultValue="SUPPORT_REQUEST">
              {Object.entries(typeLabels).map(([key, label]) => <option key={key} value={key}>
                {label}
              </option>)}
            </select>
          </label>
          <label>Тема
            <input
              name="subject"
              maxLength={255}
              required
            />
          </label>
          <label>Описание
            <textarea
              name="description"
              rows={6}
              maxLength={10000}
              required
            />
          </label>
          <label className="nl-ws-check">
            <input name="urgent" type="checkbox" />Нужна срочная поддержка
          </label>
          {policyUrl ? (<a
            href={policyUrl}
            target="_blank"
            rel="noreferrer"
          >Открыть политику анонимных обращений</a>) : (<p className="nl-ws-muted">Официальная политика пока не подключена.
            {import.meta.env.DEV ? "Только тестовые данные." : "Создание обращений временно недоступно."}
          </p>)}
          <label className="nl-ws-check">
            <input
              name="accepted"
              type="checkbox"
              required
            />Подтверждаю принятие политики анонимных обращений (версия
            {policy.data?.policyVersion ?? "—"})
          </label>
        </>) : (<>
          <label>Номер обращения
            <input
              name="ticketId"
              autoComplete="off"
              required
              maxLength={36}
            />
          </label>
          <label>Секрет восстановления
            <input
              name="secret"
              type="password"
              autoComplete="off"
              required
              minLength={43}
              maxLength={43}
            />
          </label>
        </>)}
        {error && <p role="alert" className="nl-ws-error">
          {error}
        </p>}
        <button
          type="submit"
          className="nl-ws-primary"
          disabled={busy || (mode === "create" && (!policyPublished || !policy.data || !categories.data?.length || policy.isError || categories.isError))}
        >
          {busy ? "Подождите…" : mode === "create" ? "Отправить обращение" : "Восстановить"}
        </button>
      </form>
    </Workspace>)}
  </main>);
}
