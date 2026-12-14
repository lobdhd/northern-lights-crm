import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FiRefreshCw } from "react-icons/fi";
import { useAuth } from "../../auth/context/auth.context";
import {
  CatalogError,
  CatalogPagination,
} from "../../../shared/ui/catalog/CatalogControls";
import { apiError } from "../../../shared/api/http";
import SmartTable from "../../../shared/ui/table/SmartTable";
import { ticketsApi } from "../api/tickets.api";
import {
  PriorityBadge,
  TicketStatusBadge,
  dateText,
} from "../components/TicketBits";
import { outcomeLabels, type AssignmentOutcome } from "../types/tickets.types";
import "../tickets.css";
export default function TicketAssignmentsPage() {
  const { user } = useAuth();
  const actor = user?.role === "PSYCHOLOGIST" ? user.id : "";
  const [params, setParams] = useState<{
    page: number;
    limit: number;
    outcome?: AssignmentOutcome | undefined;
  }>({ page: 1, limit: 20 });
  const q = useQuery({
    queryKey: ["tickets", actor, "assignments", params],
    enabled: !!actor,
    queryFn: ({ signal }) => ticketsApi.assignments(params, signal),
  });
  if (!actor) return null;
  return (
    <section className="nl-page cat-page">
      <div className="nl-page-title">
        <div>
          <h1>История работы</h1>
          <p>Завершённые назначения. Содержание обращений недоступно.</p>
        </div>
      </div>
      <section className="nl-panel cat-panel">
        <div className="cat-toolbar">
          <select
            aria-label="Результат"
            value={params.outcome ?? ""}
            onChange={(e) =>
              setParams((p) => ({
                ...p,
                page: 1,
                outcome: (e.target.value || undefined) as
                  AssignmentOutcome | undefined,
              }))
            }
          >
            <option value="">Все результаты</option>
            {Object.entries(outcomeLabels).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <button
            className="cat-icon cat-refresh"
            aria-label="Обновить"
            disabled={q.isFetching}
            onClick={() => void q.refetch()}
          >
            <FiRefreshCw />
          </button>
        </div>
        {q.isPending && <div className="cat-loading">Загрузка…</div>}
        {q.isError && (
          <CatalogError
            message={apiError(q.error).message}
            retry={() => void q.refetch()}
          />
        )}{" "}
        {q.data && !q.isError && (
          <>
            <SmartTable
              data={q.data.items}
              mode="basic"
              scrollHeight="min(65dvh,700px)"
              columns={[
                {
                  key: "category",
                  header: "Категория",
                  render: (r) => r.ticket.category.name,
                },
                {
                  key: "priority",
                  header: "Приоритет",
                  render: (r) => <PriorityBadge priority={r.ticket.priority} />,
                },
                {
                  key: "status",
                  header: "Текущий статус",
                  render: (r) => <TicketStatusBadge status={r.ticket.status} />,
                },
                {
                  key: "outcome",
                  header: "Результат назначения",
                  render: (r) => outcomeLabels[r.outcome],
                },
                {
                  key: "assigned",
                  header: "Принято",
                  render: (r) => dateText(r.assignedAt),
                },
                {
                  key: "ended",
                  header: "Завершено",
                  render: (r) => dateText(r.endedAt),
                },
              ]}
            />
            <CatalogPagination
              pagination={q.data.pagination}
              busy={q.isFetching}
              onPage={(page) => setParams((p) => ({ ...p, page }))}
              onLimit={(limit) => setParams((p) => ({ ...p, page: 1, limit }))}
            />
          </>
        )}
      </section>
    </section>
  );
}
