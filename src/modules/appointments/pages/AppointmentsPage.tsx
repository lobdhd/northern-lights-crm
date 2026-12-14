import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../auth/context/auth.context";
import type { CatalogPage } from "../../../shared/ui/catalog/catalog.types";
import type { DirectoryPsychologist } from "../../psychologists/types/psychologists.types";
import { psychologistsApi } from "../../psychologists/api/psychologists.api";
import { apiError } from "../../../shared/api/http";
import SmartTable from "../../../shared/ui/table/SmartTable";
import { CatalogDialog } from "../../../shared/ui/catalog/CatalogDialog";
import { Workspace, QueryState, PageNav, usePaging, dateText, localIso } from "../../../shared/ui/workspace/Workspace";
import { appointmentsApi } from "../api/appointments.api";
import { appointmentLabels, type Appointment, type AppointmentAction, type PersonName, type ScheduleSlot, type Slot } from "../types/appointments.types";
type View = "mine" | "schedule" | "admin";
type Tab = "available" | "mine" | "slots" | "managed" | "admin";
const tabLabels: Record<Tab, string> = {
  available: "Свободное время",
  mine: "Мои записи",
  slots: "Временные слоты",
  managed: "Записи ко мне",
  admin: "Все записи"
};
function name(person?: PersonName) { return person ? [person.lastName, person.firstName, person.middleName].filter(Boolean).join(" ") : "—"; }
export default function AppointmentsPage({ view }: {
  view: View;
}) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const paging = usePaging();
  const [tab, setTab] = useState<Tab>(view === "mine" ? "mine" : "slots");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [psychologistId, setPsychologistId] = useState("");
  const [directorySearch, setDirectorySearch] = useState("");
  const [create, setCreate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dialogError, setDialogError] = useState("");
  const directory = useQuery<CatalogPage<DirectoryPsychologist>>({
    queryKey: ["appointments-directory", user?.id, view, directorySearch],
    queryFn: ({ signal }) => {
      const params = { search: directorySearch.trim(), page: 1, limit: 100 };
      return view === "admin"
        ? psychologistsApi.list(params, signal)
        : psychologistsApi.available(params, signal);
    },
    enabled: view !== "schedule",
  });
  const filters = {
    page: paging.page,
    limit: paging.limit,
    from: localIso(from),
    to: localIso(to),
    psychologistId: psychologistId || undefined,
    status: status || undefined,
  };
  const rangeValid = !from || !to || (new Date(to).getTime() > new Date(from).getTime() &&
    new Date(to).getTime() - new Date(from).getTime() <= 90 * 86400000);
  const key = ["appointments", user?.id, view, tab, filters];
  const slots = useQuery<CatalogPage<Slot | ScheduleSlot>>({
    queryKey: [...key, "slots"],
    queryFn: ({ signal }) => tab === "available"
      ? appointmentsApi.available(filters, signal)
      : appointmentsApi.schedule(view === "admin" ? "admin" : "mine", filters, signal),
    enabled: rangeValid && (tab === "available" || tab === "slots"),
  });
  const records = useQuery({
    queryKey: [...key, "records"],
    queryFn: ({ signal }) => appointmentsApi.list(tab === "managed" ? "managed" : tab === "admin" ? "admin" : "mine", filters, signal),
    enabled: rangeValid && tab !== "available" && tab !== "slots",
  });
  const tabs: Tab[] = view === "mine" ? ["mine", "available"] : view === "schedule" ? ["slots", "managed"] : ["slots", "admin"];
  function choose(value: Tab) {
    setTab(value);
    setStatus("");
    paging.setPage(1);
    setError("");
  }
  async function run(task: () => Promise<unknown>, confirmation: string) {
    if (busy || !window.confirm(confirmation))
      return;
    setBusy(true);
    setError("");
    try {
      await task();
    }
    catch (cause) {
      setError(apiError(cause).message);
    }
    finally {
      await qc.invalidateQueries({ queryKey: ["appointments"] });
      void qc.invalidateQueries({ queryKey: ["dashboard"] });
      setBusy(false);
    }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const start = new Date(String(form.get("startsAt")));
    const end = new Date(String(form.get("endsAt")));
    const length = (end.getTime() - start.getTime()) / 60000;
    if (start.getTime() <= Date.now() || length < 15 || length > 120 || !Number.isFinite(length)) {
      setDialogError("Выберите будущее время и длительность от 15 до 120 минут.");
      return;
    }
    setBusy(true);
    setDialogError("");
    try {
      await appointmentsApi.createSlot({
        startsAt: start.toISOString(),
        endsAt: end.toISOString(),
        ...(view === "admin" ? { psychologistId: String(form.get("psychologistId")) } : {})
      });
      setCreate(false);
      await qc.invalidateQueries({ queryKey: ["appointments"] });
    }
    catch (cause) {
      setDialogError(apiError(cause).message);
    }
    finally {
      setBusy(false);
    }
  }
  function actions(row: Appointment) {
    const open = row.status === "PENDING" || row.status === "CONFIRMED";
    const future = new Date(row.slot.startsAt).getTime() > Date.now();
    const ended = new Date(row.slot.endsAt).getTime() <= Date.now();
    const choices: [
      AppointmentAction,
      string
    ][] = [];
    if (open && (tab !== "mine" || future || user?.role === "ADMIN"))
      choices.push(["cancel", "Отменить"]);
    if (tab === "managed" && row.status === "PENDING" && future)
      choices.push(["confirm", "Подтвердить"]);
    if (tab === "managed" && row.status === "CONFIRMED" && ended)
      choices.push(["complete", "Завершить"], ["no-show", "Неявка"]);
    return <div className="nl-ws-actions">
      {choices.map(([action, label]) => <button
        key={action}
        disabled={busy}
        onClick={() => void run(() => appointmentsApi.action(row.id, action), `${label} запись?`)}
      >
        {label}
      </button>)}
    </div>;
  }
  function slotAction(row: Slot | ScheduleSlot) {
    if (tab === "available")
      return <button
        className="nl-ws-primary"
        disabled={busy}
        onClick={() => void run(() => appointmentsApi.book(row.id), `Записаться на ${dateText(row.startsAt)}?`)}
      >Записаться</button>;
    if (!("status" in row))
      return null;
    return <button
      disabled={busy || !!row.activeAppointment || new Date(row.startsAt).getTime() <= Date.now()}
      onClick={() => void run(() => appointmentsApi.slotStatus(row.id, row.status === "AVAILABLE" ? "BLOCKED" : "AVAILABLE"), "Изменить доступность слота?")}
    >
      {row.status === "AVAILABLE" ? "Заблокировать" : "Восстановить"}
    </button>;
  }
  const slotView = tab === "available" || tab === "slots";
  return (<Workspace
    title={view === "mine" ? "Консультации" : view === "admin" ? "Расписание" : "Моё расписание"}
    actions={tab === "slots" && <button className="nl-ws-primary" onClick={() => {
      setCreate(true);
      setDialogError("");
    }}>+ Добавить слот</button>}
  >
    <div className="nl-ws-tabs">
      {tabs.map(value => <button
        key={value}
        aria-pressed={value === tab}
        onClick={() => choose(value)}
      >
        {tabLabels[value]}
      </button>)}
    </div>
    <div className="nl-ws-toolbar">
      <label>С
        <input
          type="datetime-local"
          value={from}
          onChange={e => {
            setFrom(e.target.value);
            paging.setPage(1);
          }}
        />
      </label>
      <label>До
        <input
          type="datetime-local"
          value={to}
          onChange={e => {
            setTo(e.target.value);
            paging.setPage(1);
          }}
        />
      </label>
      {view !== "schedule" && (<label>Поиск специалиста
        <input
          value={directorySearch}
          maxLength={100}
          onChange={event => setDirectorySearch(event.target.value)}
          placeholder="Фамилия или имя"
        />
      </label>)}
      {view !== "schedule" && <label>Психолог
        <select
          value={psychologistId}
          onChange={e => {
            setPsychologistId(e.target.value);
            paging.setPage(1);
          }}
        >
          <option value="">Все специалисты</option>
          {directory.data?.items.map(row => <option key={row.userId} value={row.userId}>
            {name(row.user)}
          </option>)}
        </select>
      </label>}
      {tab !== "available" && <label>Статус
        <select value={status} onChange={e => {
          setStatus(e.target.value);
          paging.setPage(1);
        }}>
          <option value="">Все статусы</option>
          {Object.entries(tab === "slots" ? { AVAILABLE: "Доступен", BLOCKED: "Заблокирован" } : appointmentLabels).map(([value, label]) => <option key={value} value={value}>
            {label}
          </option>)}
        </select>
      </label>}
      <button
        onClick={() => {
          setFrom("");
          setTo("");
          setStatus("");
          setPsychologistId("");
          setDirectorySearch("");
          paging.setPage(1);
        }}
      >Сбросить</button>
    </div>
    {view !== "schedule" && directory.isError && <QueryState
      pending={false}
      error={directory.error}
      retry={() => void directory.refetch()}
    />}
    {!rangeValid && <p className="nl-ws-error">Диапазон должен быть не больше 90 дней.</p>}
    {error && <p role="alert" className="nl-ws-error">
      {error}
    </p>}
    {rangeValid && (slotView ? (<>
      <QueryState
        pending={slots.isPending}
        error={slots.error}
        retry={() => void slots.refetch()}
      />
      {slots.data && !slots.isError && <>
        <SmartTable<Slot | ScheduleSlot>
          data={slots.data.items}
          mode="basic"
          columns={[
            { field: "startsAt", header: "Начало", render: row => dateText(row.startsAt) },
            { field: "endsAt", header: "Окончание", render: row => dateText(row.endsAt) },
            { key: "person", header: "Психолог", render: row => name(row.psychologist.user) },
            { field: "psychologist.office", header: "Кабинет" },
            {
              key: "status",
              header: "Статус",
              render: row => "status" in row ? row.activeAppointment ? "Занято" : row.status === "AVAILABLE" ? "Доступен" : "Заблокирован" : "Свободно"
            },
            { key: "action", header: "Действия", render: slotAction },
          ]}
        />
        <PageNav
          data={slots.data}
          paging={paging}
          busy={slots.isFetching}
        />
      </>}
    </>) : (<>
      <QueryState
        pending={records.isPending}
        error={records.error}
        retry={() => void records.refetch()}
      />
      {records.data && !records.isError && <>
        <SmartTable<Appointment>
          data={records.data.items}
          mode="basic"
          columns={[
            { field: "slot.startsAt", header: "Начало", render: row => dateText(row.slot.startsAt) },
            { field: "slot.endsAt", header: "Окончание", render: row => dateText(row.slot.endsAt) },
            { key: "person", header: "Психолог", render: row => name(row.slot.psychologist.user) },
            ...(tab === "managed" ? [{ key: "requester", header: "Записался", render: (row: Appointment) => name(row.requester) }] : []),
            { field: "slot.psychologist.office", header: "Кабинет" },
            { field: "status", header: "Статус", render: row => appointmentLabels[row.status] },
            { key: "actions", header: "Действия", render: actions },
          ]}
        />
        <PageNav
          data={records.data}
          paging={paging}
          busy={records.isFetching}
        />
      </>}
    </>))}
    {create && <CatalogDialog
      title="Новый слот"
      busy={busy}
      close={() => setCreate(false)}
    >
      <form className="cat-form nl-ws-form" onSubmit={event => void submit(event)}>
        {view === "admin" && (<label>Поиск специалиста
          <input
            value={directorySearch}
            maxLength={100}
            onChange={event => setDirectorySearch(event.target.value)}
          />
        </label>)}
        {view === "admin" && <label>Психолог
          <select
            name="psychologistId"
            required
            defaultValue=""
          >
            <option value="" disabled>Выберите специалиста</option>
            {directory.data?.items.map(row => <option key={row.userId} value={row.userId}>
              {name(row.user)}
            </option>)}
          </select>
        </label>}
        <label>Начало
          <input
            name="startsAt"
            type="datetime-local"
            required
          />
        </label>
        <label>Окончание
          <input
            name="endsAt"
            type="datetime-local"
            required
          />
        </label>
        <p className="nl-ws-muted">15–120 минут, местное время устройства.</p>
        {dialogError && <p className="nl-ws-error">
          {dialogError}
        </p>}
        <button
          className="cat-primary"
          disabled={busy}
          type="submit"
        >Создать</button>
      </form>
    </CatalogDialog>}
  </Workspace>);
}
