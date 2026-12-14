import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CatalogDialog } from "../../../shared/ui/catalog/CatalogDialog";
import { CatalogError } from "../../../shared/ui/catalog/CatalogControls";
import { apiError } from "../../../shared/api/http";
import SmartTable from "../../../shared/ui/table/SmartTable";
import { priorityLabels, type Priority } from "../../categories/types/categories.types";
import TicketChat from "../../messages/components/TicketChat";
import { ticketsApi } from "../api/tickets.api";
import { statusLabels, typeLabels, type TicketAction, type TicketView } from "../types/tickets.types";
import { dateText, PriorityBadge, TicketStatusBadge } from "./TicketBits";

const actionNames: Record<TicketAction, string> = {
  claim: "Взять в работу",
  release: "Вернуть в очередь",
  resolve: "Отметить решённым",
  close: "Закрыть обращение",
  reopen: "Открыть повторно",
};

type Props = {
  actor: string;
  id: string;
  view: TicketView;
  close: () => void;
  onClaim: () => void;
};

type Operation =
  | { kind: "action"; value: TicketAction }
  | { kind: "status"; value: "IN_PROGRESS" | "WAITING_FOR_USER" }
  | { kind: "priority"; value: Priority }
  | { kind: "note"; value: string };

export default function TicketDetails({ actor, id, view, close, onClaim }: Props) {
  const qc = useQueryClient();
  const admin = view === "admin";
  const queue = view === "queue";
  const [historyPage, setHistoryPage] = useState(1);
  const [notesPage, setNotesPage] = useState(1);
  const [tab, setTab] = useState<"info" | "chat" | "history" | "notes">("info");
  const [note, setNote] = useState("");
  const [confirm, setConfirm] = useState<TicketAction | null>(null);
  const detail = useQuery({
    queryKey: ["tickets", actor, "detail", view, id],
    queryFn: ({ signal }) => ticketsApi.detail(id, admin, signal),
    enabled: !queue,
    retry: false,
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: true,
    refetchInterval: 15000,
  });
  const ticket = detail.isError ? undefined : detail.data;
  const working = !!ticket && view === "assigned" && ticket.assignedPsychologistId === actor &&
    (ticket.status === "IN_PROGRESS" || ticket.status === "WAITING_FOR_USER");
  const chatAllowed = !!ticket && (view === "mine" || working);
  const history = useQuery({
    queryKey: ["tickets", actor, "history", view, id, historyPage],
    queryFn: ({ signal }) => ticketsApi.history(id, historyPage, signal),
    enabled: !admin && !queue && !!ticket && tab === "history",
    retry: false,
    gcTime: 0,
  });
  const notes = useQuery({
    queryKey: ["tickets", actor, "notes", id, notesPage],
    queryFn: ({ signal }) => ticketsApi.notes(id, notesPage, signal),
    enabled: working && tab === "notes",
    retry: false,
    gcTime: 0,
  });
  const mutation = useMutation({
    gcTime: 0,
    mutationFn: async (operation: Operation) => {
      switch (operation.kind) {
        case "action": await ticketsApi.action(id, operation.value); break;
        case "status": await ticketsApi.status(id, operation.value); break;
        case "priority": await ticketsApi.priority(id, operation.value); break;
        case "note": await ticketsApi.note(id, operation.value); break;
      }
    },
    onSuccess: async (_result, operation) => {
      setConfirm(null);
      if (operation.kind === "note") {
        setNote("");
        setNotesPage(1);
      }
      if (operation.kind === "action" && ["release", "resolve", "claim"].includes(operation.value)) {
        await qc.cancelQueries({ queryKey: ["tickets", actor] });
        await qc.cancelQueries({ queryKey: ["messages", actor, id] });
        qc.removeQueries({ queryKey: ["tickets", actor, "detail", view, id] });
        qc.removeQueries({ queryKey: ["tickets", actor, "history", view, id] });
        qc.removeQueries({ queryKey: ["tickets", actor, "notes", id] });
        qc.removeQueries({ queryKey: ["messages", actor, id] });
        if (operation.value === "claim") onClaim();
        else close();
      }
      await qc.invalidateQueries({ queryKey: ["tickets", actor] });
      await qc.invalidateQueries({ queryKey: ["messages", actor, id] });
    },
    onError: async (error) => {
      if (["TICKET_CONFLICT", "TICKET_NOT_FOUND", "FORBIDDEN", "INVALID_SESSION"].includes(apiError(error).code)) {
        await qc.invalidateQueries({ queryKey: ["tickets", actor] });
        await qc.invalidateQueries({ queryKey: ["messages", actor, id] });
      }
    },
  });
  const busy = mutation.isPending;
  const error = mutation.isError ? apiError(mutation.error).message : "";

  function choose(action: TicketAction) {
    mutation.reset();
    setConfirm(action);
  }

  function submitNote(event: FormEvent) {
    event.preventDefault();
    if (working && !busy && note.trim()) {
      mutation.mutate({ kind: "note", value: note.trim() });
    }
  }

  function revokeChat() {
    void qc.invalidateQueries({ queryKey: ["tickets", actor] });
    if (view === "assigned") {
      void qc.cancelQueries({ queryKey: ["tickets", actor, "detail", view, id] });
      qc.removeQueries({ queryKey: ["tickets", actor, "detail", view, id] });
      qc.removeQueries({ queryKey: ["tickets", actor, "notes", id] });
      qc.removeQueries({ queryKey: ["tickets", actor, "history", view, id] });
      close();
    }
  }

  if (queue) {
    return (
      <CatalogDialog title="Принять обращение?" busy={busy} close={close}>
        <div className="cat-form">
          <p className="cat-info">
            После принятия станут доступны содержание и данные автора (если обращение не анонимное).
            Обращение может принять только один специалист.
          </p>
          {error && <CatalogError message={error} />}
          <footer className="cat-dialog-footer">
            <button className="cat-secondary" disabled={busy} onClick={close}>Отмена</button>
            <button className="cat-primary" disabled={busy} onClick={() => mutation.mutate({ kind: "action", value: "claim" })}>
              {busy ? "Принятие…" : "Взять в работу"}
            </button>
          </footer>
        </div>
      </CatalogDialog>
    );
  }

  return (
    <CatalogDialog title={admin ? "Карточка обращения" : "Обращение"} busy={busy} close={close}>
      <div className="cat-form ticket-detail">
        {detail.isPending && <p>Загрузка…</p>}
        {detail.isError && <CatalogError message={apiError(detail.error).message} retry={() => void detail.refetch()} />}
        {ticket && (
          <>
            <div className="ticket-badges">
              <TicketStatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
              {ticket.isAnonymous && <span className="cat-badge">Анонимное</span>}
              {ticket.urgentRequested && <span className="ticket-badge ticket-priority-high">Запрошено срочно</span>}
            </div>
            <div className="ticket-meta">
              <div>Категория<strong>{ticket.category.name}</strong></div>
              <div>Тип<strong>{typeLabels[ticket.type]}</strong></div>
              <div>Создано<strong>{dateText(ticket.createdAt)}</strong></div>
              <div>Обновлено<strong>{dateText(ticket.updatedAt)}</strong></div>
              {admin && (
                <>
                  <div>Назначение<strong>{ticket.assignedPsychologistId ? "Назначен психолог" : "Нет назначения"}</strong></div>
                  <div>Первый ответ<strong>{dateText(ticket.firstResponseAt)}</strong></div>
                </>
              )}
            </div>
            {admin ? (
              <p className="cat-info">
                Администратору доступны только служебные данные. Тема, содержание, переписка и личные заметки скрыты.
              </p>
            ) : (
              <>
                <div className="ticket-tabs" role="group" aria-label="Разделы обращения">
                  <button className={tab === "info" ? "cat-primary" : "cat-secondary"} onClick={() => setTab("info")}>Содержание</button>
                  {chatAllowed && (
                    <button className={tab === "chat" ? "cat-primary" : "cat-secondary"} onClick={() => setTab("chat")}>Переписка</button>
                  )}
                  <button className={tab === "history" ? "cat-primary" : "cat-secondary"} onClick={() => setTab("history")}>История</button>
                  {working && (
                    <button className={tab === "notes" ? "cat-primary" : "cat-secondary"} onClick={() => setTab("notes")}>Мои заметки</button>
                  )}
                </div>
                {tab === "info" && (
                  <>
                    <h3>{ticket.subject}</h3>
                    <p className="ticket-body">{ticket.description}</p>
                    {working && (
                      <p className="cat-description">
                        Автор: {ticket.isAnonymous ? "Анонимно" : ticket.author ? [ticket.author.lastName, ticket.author.firstName, ticket.author.middleName].filter(Boolean).join(" ") : "—"}
                      </p>
                    )}
                  </>
                )}
                {tab === "chat" && chatAllowed && (
                  <TicketChat
                    key={`${actor}:${id}`}
                    ticketId={id}
                    actor={actor}
                    side={view === "assigned" ? "PSYCHOLOGIST" : "AUTHOR"}
                    onAccessRevoked={revokeChat}
                  />
                )}
                {tab === "history" && (
                  <>
                    {history.isPending && <p>Загрузка…</p>}
                    {history.isError && <CatalogError message={apiError(history.error).message} retry={() => void history.refetch()} />}
                    {history.data && !history.isError && (
                      <>
                        <SmartTable
                          data={history.data.items}
                          mode="basic"
                          minWidth={420}
                          scrollHeight={260}
                          columns={[
                            { field: "createdAt", header: "Дата", render: (row) => dateText(row.createdAt) },
                            { key: "status", header: "Статус", render: (row) => row.toStatus ? `${row.fromStatus ? statusLabels[row.fromStatus] + " → " : ""}${statusLabels[row.toStatus]}` : "—" },
                            { key: "priority", header: "Приоритет", render: (row) => row.toPriority ? `${row.fromPriority ? priorityLabels[row.fromPriority] + " → " : ""}${priorityLabels[row.toPriority]}` : "—" },
                          ]}
                        />
                        <div className="ticket-paging">
                          <button aria-label="Предыдущая страница истории" disabled={historyPage === 1 || history.isFetching} onClick={() => setHistoryPage((page) => page - 1)}>←</button>
                          <span>{historyPage} / {Math.max(1, history.data.pagination.totalPages)}</span>
                          <button aria-label="Следующая страница истории" disabled={historyPage >= history.data.pagination.totalPages || history.isFetching} onClick={() => setHistoryPage((page) => page + 1)}>→</button>
                        </div>
                      </>
                    )}
                  </>
                )}
                {tab === "notes" && working && (
                  <>
                    <p className="cat-info">Личные заметки доступны только вам, пока обращение назначено вам.</p>
                    <form onSubmit={submitNote}>
                      <label>
                        Новая заметка
                        <textarea rows={3} required maxLength={10000} value={note} onChange={(event) => setNote(event.target.value)} />
                      </label>
                      <button className="cat-primary" disabled={busy || !note.trim()}>Добавить заметку</button>
                    </form>
                    {notes.isPending && <p>Загрузка…</p>}
                    {notes.isError && <CatalogError message={apiError(notes.error).message} retry={() => void notes.refetch()} />}
                    {notes.data && !notes.isError && (
                      <>
                        <SmartTable
                          data={notes.data.items}
                          mode="basic"
                          minWidth={380}
                          columns={[
                            { field: "createdAt", header: "Дата", render: (row) => dateText(row.createdAt) },
                            { field: "body", header: "Заметка", render: (row) => <span className="ticket-body">{row.body}</span> },
                          ]}
                        />
                        <div className="ticket-paging">
                          <button className="cat-icon" aria-label="Предыдущая страница заметок" disabled={notesPage === 1 || notes.isFetching} onClick={() => setNotesPage((page) => page - 1)}>←</button>
                          <span>{notesPage} / {Math.max(1, notes.data.pagination.totalPages)}</span>
                          <button className="cat-icon" aria-label="Следующая страница заметок" disabled={notesPage >= notes.data.pagination.totalPages || notes.isFetching} onClick={() => setNotesPage((page) => page + 1)}>→</button>
                        </div>
                      </>
                    )}
                  </>
                )}
              </>
            )}
            {(working || admin) && ["NEW", "REOPENED", "IN_PROGRESS", "WAITING_FOR_USER"].includes(ticket.status) && (
              <label>
                Приоритет
                <select value={ticket.priority} disabled={busy} onChange={(event) => mutation.mutate({ kind: "priority", value: event.target.value as Priority })}>
                  {Object.entries(priorityLabels).map(([key, value]) => <option key={key} value={key}>{value}</option>)}
                </select>
              </label>
            )}
            {working && (
              <>
                <label>
                  Рабочий статус
                  <select value={ticket.status} disabled={busy} onChange={(event) => mutation.mutate({ kind: "status", value: event.target.value as "IN_PROGRESS" | "WAITING_FOR_USER" })}>
                    <option value="IN_PROGRESS">В работе</option>
                    <option value="WAITING_FOR_USER">Ожидает ответа</option>
                  </select>
                </label>
                <div className="ticket-actions">
                  <button className="cat-secondary" disabled={busy} onClick={() => choose("release")}>Вернуть в очередь</button>
                  <button className="cat-primary" disabled={busy} onClick={() => choose("resolve")}>Отметить решённым</button>
                </div>
              </>
            )}
            {view === "mine" && (ticket.status === "RESOLVED" || ticket.status === "CLOSED") && (
              <div className="ticket-actions">
                {ticket.status === "RESOLVED" && <button className="cat-primary" disabled={busy} onClick={() => choose("close")}>Закрыть</button>}
                <button className="cat-secondary" disabled={busy} onClick={() => choose("reopen")}>Открыть повторно</button>
              </div>
            )}
            {confirm && (
              <div className="ticket-confirm">
                <strong>{actionNames[confirm]}?</strong>
                <p className="cat-description">
                  {confirm === "release" || confirm === "resolve" ? "После подтверждения доступ к содержанию и заметкам будет закрыт." : "Статус обращения изменится."}
                </p>
                <div className="ticket-actions">
                  <button className="cat-secondary" disabled={busy} onClick={() => setConfirm(null)}>Отмена</button>
                  <button className="cat-primary" disabled={busy} onClick={() => mutation.mutate({ kind: "action", value: confirm })}>Подтвердить</button>
                </div>
              </div>
            )}
          </>
        )}
        {error && <CatalogError message={error} />}
      </div>
    </CatalogDialog>
  );
}
