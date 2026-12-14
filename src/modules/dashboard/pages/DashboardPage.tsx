import { Link } from "react-router";
import {
  FiArrowUpRight,
  FiRefreshCw,
  FiMessageSquare,
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiBarChart2,
  FiShield,
} from "react-icons/fi";
import type { IconType } from "react-icons";
import { useAuth } from "../../auth/context/auth.context";
import { useDashboard } from "../hooks/useDashboard";
import { apiError } from "../../../shared/api/http";
import { navigationFor, roleLabels } from "../../../layouts/config/navigation";
import type { CountRow, DashboardData } from "../types/dashboard.types";
const statuses: Record<string, string> = {
  NEW: "Новые",
  IN_PROGRESS: "В работе",
  WAITING_FOR_USER: "Ожидают ответа",
  RESOLVED: "Решённые",
  CLOSED: "Закрытые",
  REOPENED: "Открыты повторно",
  ACTIVE: "Активные",
  COMPLETED: "Завершённые",
  RELEASED: "Возвращённые",
  PENDING: "Ожидают подтверждения",
  CONFIRMED: "Подтверждённые",
  CANCELLED: "Отменённые",
  NO_SHOW: "Неявка",
};
interface Metric {
  label: string;
  value: number | null;
  icon: IconType;
  note?: string;
  unit?: string;
}
function metricsFor(result: DashboardData): Metric[] {
  if (result.role === "ADMIN")
    return [
      {
        label: "Обращения",
        value: result.data.tickets.total,
        icon: FiMessageSquare,
      },
      {
        label: "Консультации",
        value: result.data.consultations.total,
        icon: FiCalendar,
      },
      {
        label: "Среднее время ответа",
        value: result.data.tickets.averageFirstResponseHours,
        icon: FiClock,
        unit: "ч",
      },
      {
        label: "Среднее время решения",
        value: result.data.tickets.averageResolutionHours,
        icon: FiCheckCircle,
        unit: "ч",
      },
    ];
  if (result.role === "PSYCHOLOGIST")
    return [
      {
        label: "Обращения в работе",
        value: result.data.activeTickets.total,
        icon: FiMessageSquare,
      },
      {
        label: "Завершённые назначения",
        value:
          result.data.assignments.byOutcome.find(
            (row) => row.key === "COMPLETED",
          )?.count ?? 0,
        icon: FiCheckCircle,
      },
      {
        label: "Предстоящие консультации",
        value: result.data.consultations.upcoming,
        icon: FiCalendar,
      },
      {
        label: "Всего назначений",
        value: result.data.assignments.total,
        icon: FiBarChart2,
      },
    ];
  return [
    {
      label: "Мои обращения",
      value: result.data.tickets.total,
      icon: FiMessageSquare,
    },
    {
      label: "Мои консультации",
      value: result.data.appointments.total,
      icon: FiCalendar,
    },
  ];
}
function Distribution({
  title,
  rows,
}: {
  title: string;
  rows: CountRow[] | null;
}) {
  const max = Math.max(1, ...(rows ?? []).map((row) => row.count));
  return (
    <section className="nl-panel nl-distribution">
      <h2>{title}</h2>
      {rows === null ? (
        <p className="nl-empty-text">
          Данные скрыты для защиты конфиденциальности.
        </p>
      ) : rows.length === 0 ? (
        <p className="nl-empty-text">Пока нет данных.</p>
      ) : (
        <div className="nl-bars">
          {rows.map((row) => (
            <div key={row.key}>
              <div className="nl-bar-label">
                <span>{statuses[row.key] ?? row.key}</span>
                <strong>{row.count}</strong>
              </div>
              <div className="nl-bar-track">
                <div style={{ width: `${(row.count / max) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
export default function DashboardPage() {
  const { user } = useAuth();
  const query = useDashboard(user);
  if (!user) return null;
  const result = query.data;
  const quickPaths =
    user.role === "ADMIN"
      ? ["/users", "/groups", "/tickets/admin", "/analytics"]
      : user.role === "PSYCHOLOGIST"
        ? [
            "/tickets/queue",
            "/tickets/assigned",
            "/appointments/schedule",
            "/analytics/psychologist",
          ]
        : [
            "/tickets/mine",
            "/appointments/mine",
            "/psychologists",
            "/settings",
          ];
  const available = navigationFor(user.role);
  const quick = quickPaths.flatMap((path) =>
    available.filter((item) => item.path === path),
  );
  return (
    <section className="nl-page nl-dashboard">
      <div className="nl-page-title">
        <div>
          <p className="nl-kicker">{roleLabels[user.role]}</p>
          <h1>Здравствуйте, {user.firstName}!</h1>
          <p>
            {user.role === "STUDENT"
              ? "Здесь можно найти поддержку и связаться со специалистом."
              : "Обзор работы и быстрый доступ к основным разделам."}
          </p>
        </div>
        <button
          className="nl-outline-btn"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          <FiRefreshCw className={query.isFetching ? "nl-spin" : ""} /> Обновить
        </button>
      </div>
      <div className="nl-welcome">
        <div>
          <span className="nl-kicker">Northern Lights</span>
          <h2>
            {user.role === "ADMIN"
              ? "Управление платформой"
              : user.role === "PSYCHOLOGIST"
                ? "Ваше рабочее пространство"
                : "Поддержка рядом"}
          </h2>
          <p>
            {user.role === "ADMIN"
              ? "Управляйте пользователями, справочниками и обезличенной статистикой."
              : user.role === "PSYCHOLOGIST"
                ? "Обращения, расписание и консультации в одном месте."
                : "Обращайтесь за помощью в удобное для вас время."}
          </p>
        </div>
        <span className="nl-welcome-mark" aria-hidden="true">
          <FiShield />
        </span>
      </div>
      <div className="nl-section-heading">
        <h2>Сводка</h2>
        {result?.role === "ADMIN" && (
          <span>Завершённый месяц · {result.data.period.month} UTC</span>
        )}
      </div>
      {query.isPending && (
        <div
          className="nl-metrics"
          aria-label="Загрузка статистики"
          role="status"
        >
          {Array.from({ length: user.role === "STUDENT" ? 2 : 4 }, (_, i) => (
            <div className="nl-panel nl-metric nl-skeleton" key={i} />
          ))}
        </div>
      )}
      {query.isError && (
        <div className="nl-panel nl-error" role="alert">
          <p>{apiError(query.error).message}</p>
          <button
            className="nl-outline-btn"
            onClick={() => void query.refetch()}
          >
            Повторить
          </button>
        </div>
      )}
      {result && (
        <>
          <div className="nl-metrics">
            {metricsFor(result).map(({ label, value, icon: Icon, unit }) => (
              <div className="nl-panel nl-metric" key={label}>
                <span className="nl-feature-icon">
                  <Icon />
                </span>
                <span className="nl-metric-label">{label}</span>
                <strong className="nl-metric-value">
                  {value === null
                    ? "—"
                    : `${new Intl.NumberFormat("ru-RU").format(value)}${unit ? ` ${unit}` : ""}`}
                </strong>
                {value === null && <small>Недостаточно данных</small>}
              </div>
            ))}
          </div>
          <div className="nl-dashboard-grid">
            {result.role === "ADMIN" ? (
              <>
                <Distribution
                  title="Статусы обращений"
                  rows={result.data.tickets.byStatus}
                />
                <Distribution
                  title="Статусы консультаций"
                  rows={result.data.consultations.byStatus}
                />
              </>
            ) : result.role === "PSYCHOLOGIST" ? (
              <>
                <Distribution
                  title="Текущие обращения"
                  rows={result.data.activeTickets.byStatus}
                />
                <Distribution
                  title="История назначений"
                  rows={result.data.assignments.byOutcome}
                />
              </>
            ) : (
              <>
                <Distribution
                  title="Мои обращения"
                  rows={result.data.tickets.byStatus}
                />
                <Distribution
                  title="Мои консультации"
                  rows={result.data.appointments.byStatus}
                />
              </>
            )}
          </div>
        </>
      )}
      <div className="nl-section-heading">
        <h2>Быстрый доступ</h2>
      </div>
      <div className="nl-quick-grid">
        {quick.map(({ path, label, description, icon: Icon }) => (
          <Link className="nl-panel nl-quick" key={path} to={path}>
            <span className="nl-feature-icon">
              <Icon />
            </span>
            <div>
              <strong>{label}</strong>
              <p>{description}</p>
            </div>
            <FiArrowUpRight className="nl-quick-arrow" />
          </Link>
        ))}
      </div>
    </section>
  );
}
