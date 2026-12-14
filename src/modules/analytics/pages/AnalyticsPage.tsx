import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../auth/context/auth.context";
import { Workspace, QueryState, dateText } from "../../../shared/ui/workspace/Workspace";
import { statusLabels } from "../../tickets/types/tickets.types";
import { appointmentLabels } from "../../appointments/types/appointments.types";
import { analyticsApi } from "../api/analytics.api";
const labels: Record<string, string> = {
  ...statusLabels,
  ...appointmentLabels,
  ACTIVE: "Активные",
  RELEASED: "Возвращены",
  COMPLETED: "Завершены",
  ANONYMOUS: "Анонимные",
  REGISTERED: "С аккаунтом"
};
function previousMonth() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)).toISOString().slice(0, 7);
}
function Metric({ title, value, unit = "" }: {
  title: string;
  value: number | null;
  unit?: string;
}) {
  return <div className="nl-ws-card nl-ws-metric">
    <span className="nl-ws-muted">
      {title}
    </span>
    <strong>
      {value === null ? "—" : `${value}${unit}`}
    </strong>
  </div>;
}
function Distribution({ title, rows }: {
  title: string;
  rows: {
    key: string;
    count: number;
    name?: string;
  }[] | null;
}) {
  const total = rows?.reduce((sum, row) => sum + row.count, 0) ?? 0;
  return (<section className="nl-ws-card">
    <h2>
      {title}
    </h2>
    {rows === null ? <p className="nl-ws-muted">Скрыто для защиты конфиденциальности.</p> : !rows.length ? <p className="nl-ws-muted">Нет данных.</p> : (<div className="nl-ws-bars">
      {rows.map(row => <div key={row.key}>
        <div className="nl-ws-heading">
          <span>
            {row.name ?? labels[row.key] ?? row.key}
          </span>
          <strong>
            {row.count}
          </strong>
        </div>
        <div className="nl-ws-bar">
          <span style={{ width: `${total ? row.count / total * 100 : 0}%` }} />
        </div>
      </div>)}
    </div>)}
  </section>);
}
export default function AnalyticsPage({ view }: {
  view: "admin" | "psychologist";
}) {
  const { user } = useAuth();
  const [month, setMonth] = useState(previousMonth);
  const admin = useQuery({
    queryKey: ["analytics", user?.id, "admin", month],
    queryFn: ({ signal }) => analyticsApi.admin(month, signal),
    enabled: view === "admin" && !!month && month <= previousMonth()
  });
  const personal = useQuery({
    queryKey: ["analytics", user?.id, "psychologist"],
    queryFn: ({ signal }) => analyticsApi.psychologist(signal),
    enabled: view === "psychologist"
  });
  const data = admin.isError ? undefined : admin.data;
  const work = personal.isError ? undefined : personal.data;
  return (<Workspace
    title={view === "admin" ? "Аналитика" : "Моя статистика"}
    actions={view === "admin" && <label>Месяц UTC
      <input
        type="month"
        min="2000-01"
        max={previousMonth()}
        value={month}
        onChange={event => setMonth(event.target.value)}
      />
    </label>}
  >
    {view === "admin" ? <>
      {month && month <= previousMonth() ? <QueryState
        pending={admin.isPending}
        error={admin.error}
        retry={() => void admin.refetch()}
      /> : <p>Выберите завершённый календарный месяц.</p>}
      {data && month <= previousMonth() && <>
        <p className="nl-ws-muted">Период:
          {data.period.month} UTC. Малые выборки скрыты сервером (порог
          {data.privacyThreshold}); «—» не означает ноль.
        </p>
        <div className="nl-ws-grid">
          <Metric title="Обращения" value={data.tickets.total} />
          <Metric title="Консультации" value={data.consultations.total} />
          <Metric
            title="Среднее до первого ответа"
            value={data.tickets.averageFirstResponseHours}
            unit=" ч"
          />
          <Metric
            title="Среднее до решения"
            value={data.tickets.averageResolutionHours}
            unit=" ч"
          />
          <Metric
            title="Доля анонимных"
            value={data.tickets.anonymousSharePercent}
            unit="%"
          />
        </div>
        <div className="nl-ws-grid">
          <Distribution title="Статусы обращений" rows={data.tickets.byStatus} />
          <Distribution title="Категории" rows={data.tickets.byCategory} />
          <Distribution title="Статусы консультаций" rows={data.consultations.byStatus} />
          <Distribution title="Анонимность" rows={data.tickets.byAnonymity} />
        </div>
        <small className="nl-ws-muted">Обновлено:
          {dateText(data.asOf)}
        </small>
      </>}
    </> : <>
      <QueryState
        pending={personal.isPending}
        error={personal.error}
        retry={() => void personal.refetch()}
      />
      {work && <>
        <div className="nl-ws-grid">
          <Metric title="Активные обращения" value={work.activeTickets.total} />
          <Metric title="Всего назначений" value={work.assignments.total} />
          <Metric title="Консультации" value={work.consultations.total} />
          <Metric title="Предстоящие консультации" value={work.consultations.upcoming} />
        </div>
        <div className="nl-ws-grid">
          <Distribution title="В работе" rows={work.activeTickets.byStatus} />
          <Distribution title="Назначения" rows={work.assignments.byOutcome} />
          <Distribution title="Консультации" rows={work.consultations.byStatus} />
        </div>
        <small className="nl-ws-muted">Обновлено:
          {dateText(work.asOf)}
        </small>
      </>}
    </>}
  </Workspace>);
}
