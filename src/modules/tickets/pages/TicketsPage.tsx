import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { FiPlus, FiEye, FiRefreshCw } from "react-icons/fi";
import { useAuth } from "../../auth/context/auth.context";
import { useAvailableCategories } from "../../categories/hooks/useCategories";
import {
  priorityLabels,
  type Priority,
} from "../../categories/types/categories.types";
import { apiError } from "../../../shared/api/http";
import {
  CatalogError,
  CatalogPagination,
} from "../../../shared/ui/catalog/CatalogControls";
import SmartTable, {
  type SmartColumn,
} from "../../../shared/ui/table/SmartTable";
import { useTickets } from "../hooks/useTickets";
import { ticketsApi } from "../api/tickets.api";
import TicketForm from "../components/TicketForm";
import TicketDetails from "../components/TicketDetails";
import {
  dateText,
  TicketStatusBadge,
  PriorityBadge,
} from "../components/TicketBits";
import {
  statusLabels,
  typeLabels,
  type Ticket,
  type TicketView,
  type TicketFilters,
  type TicketStatus,
  type TicketType,
} from "../types/tickets.types";
import "../tickets.css";
const titles: Record<TicketView, string> = {
  mine: "Мои обращения",
  queue: "Общая очередь",
  assigned: "В работе",
  admin: "Обращения",
};
const info: Record<TicketView, string> = {
  mine: "Личные обращения за поддержкой.",
  queue: "Содержимое скрыто до принятия обращения.",
  assigned: "Обращения, назначенные вам.",
  admin: "Служебные данные без доступа к содержанию.",
};
export default function TicketsPage({ view }: { view: TicketView }) {
  const { user } = useAuth();
  const actor = user?.id ?? "";
  const allowed =
    !!user &&
    (view === "mine" ||
      (view === "admin"
        ? user.role === "ADMIN"
        : user.role === "PSYCHOLOGIST"));
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [filters, setFilters] = useState<TicketFilters>({ page: 1, limit: 20 });
  const [form, setForm] = useState(false);
  const [detail, setDetail] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const query = useTickets(allowed ? actor : "", view, filters);
  const categories = useAvailableCategories();
  const create = useMutation({
    mutationFn: ticketsApi.create,
    onSuccess: async () => {
      setForm(false);
      setNotice("Обращение создано");
      setFilters((old) => ({ ...old, page: 1 }));
      await qc.invalidateQueries({ queryKey: ["tickets", actor] });
    },
  });
  function change(patch: Partial<TicketFilters>) {
    setFilters((old) => ({ ...old, ...patch, page: 1 }));
  }
  const visibleStatuses = Object.entries(statusLabels).filter(([key]) =>
    view === "queue"
      ? ["NEW", "REOPENED"].includes(key)
      : view === "assigned"
        ? ["IN_PROGRESS", "WAITING_FOR_USER"].includes(key)
        : true,
  );
  const columns: SmartColumn<Ticket>[] = [
    ...(view === "mine" || view === "assigned"
      ? [
          {
            key: "subject",
            header: "Тема",
            render: (t: Ticket) => <strong>{t.subject ?? "—"}</strong>,
          },
        ]
      : []),
    {
      key: "category",
      header: "Категория",
      render: (t) => (
        <>
          <strong>{t.category.name}</strong>
          {t.isAnonymous && <p className="cat-row-description">Анонимное</p>}
        </>
      ),
    },
    { key: "type", header: "Тип", render: (t) => typeLabels[t.type] },
    {
      key: "priority",
      header: "Приоритет",
      render: (t) => (
        <>
          <PriorityBadge priority={t.priority} />
          {t.urgentRequested && (
            <p className="cat-row-description">Запрошено срочно</p>
          )}
        </>
      ),
    },
    {
      key: "status",
      header: "Статус",
      render: (t) => <TicketStatusBadge status={t.status} />,
    },
    { key: "created", header: "Создано", render: (t) => dateText(t.createdAt) },
    {
      key: "actions",
      header: "Действия",
      align: "right",
      render: (t) => (
        <button className="cat-secondary" onClick={() => setDetail(t.id)}>
          {view === "queue" ? (
            "Взять в работу"
          ) : (
            <>
              <FiEye /> Открыть
            </>
          )}
        </button>
      ),
    },
  ];
  if (!allowed) return null;
  return (
    <section className="nl-page cat-page">
      <div className="nl-page-title">
        <div>
          <h1>{titles[view]}</h1>
          <p>{info[view]}</p>
        </div>
        {view === "mine" && (
          <button
            className="cat-primary"
            disabled={categories.isError || !categories.data?.length}
            onClick={() => {
              create.reset();
              setNotice("");
              setForm(true);
            }}
          >
            <FiPlus /> Новое обращение
          </button>
        )}
      </div>
      {notice && (
        <p role="status" className="cat-notice">
          {notice}
        </p>
      )}
      {view === "mine" && categories.data?.length === 0 && (
        <p className="cat-info">
          Нет активных категорий. Обратитесь к администратору.
        </p>
      )}
      <section className="nl-panel cat-panel">
        <div className="cat-toolbar">
          <select
            aria-label="Категория"
            value={filters.categoryId ?? ""}
            onChange={(e) =>
              change({ categoryId: e.target.value || undefined })
            }
          >
            <option value="">Все категории</option>
            {categories.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Тип"
            value={filters.type ?? ""}
            onChange={(e) =>
              change({
                type: (e.target.value || undefined) as TicketType | undefined,
              })
            }
          >
            <option value="">Все типы</option>
            {Object.entries(typeLabels).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select
            aria-label="Статус"
            value={filters.status ?? ""}
            onChange={(e) =>
              change({
                status: (e.target.value || undefined) as
                  TicketStatus | undefined,
              })
            }
          >
            <option value="">Все статусы</option>
            {visibleStatuses.map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select
            aria-label="Приоритет"
            value={filters.priority ?? ""}
            onChange={(e) =>
              change({
                priority: (e.target.value || undefined) as Priority | undefined,
              })
            }
          >
            <option value="">Все приоритеты</option>
            {Object.entries(priorityLabels).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <button
            className="cat-icon cat-refresh"
            aria-label="Обновить"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            <FiRefreshCw className={query.isFetching ? "nl-spin" : undefined} />
          </button>
        </div>
        {categories.isError && (
          <CatalogError
            message="Не удалось загрузить категории"
            retry={() => void categories.refetch()}
          />
        )}{" "}
        {query.isPending && <div className="cat-loading">Загрузка…</div>}
        {query.isError && (
          <CatalogError
            message={apiError(query.error).message}
            retry={() => void query.refetch()}
          />
        )}{" "}
        {query.data && !query.isError && (
          <>
            <SmartTable
              data={query.data.items}
              columns={columns}
              mode="basic"
              scrollHeight="min(65dvh, 700px)"
              minWidth={800}
              emptyText="Обращений нет"
              emptyDescription="Нет записей по выбранным фильтрам."
            />
            <CatalogPagination
              pagination={query.data.pagination}
              busy={query.isFetching}
              onPage={(page) => setFilters((old) => ({ ...old, page }))}
              onLimit={(limit) => change({ limit })}
            />
          </>
        )}
      </section>
      {form && (
        <TicketForm
          categories={categories.data ?? []}
          busy={create.isPending}
          error={create.isError ? apiError(create.error).message : ""}
          close={() => setForm(false)}
          save={(input) => create.mutate(input)}
        />
      )}{" "}
      {detail && (
        <TicketDetails
          key={detail}
          actor={actor}
          view={view}
          id={detail}
          close={() => setDetail(null)}
          onClaim={() => {
            setDetail(null);
            navigate("/tickets/assigned");
          }}
        />
      )}
    </section>
  );
}
