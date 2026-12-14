import {
  priorityLabels,
  type Priority,
} from "../../categories/types/categories.types";
import { statusLabels, type TicketStatus } from "../types/tickets.types";
export function dateText(v: string | null | undefined) {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleString("ru-RU", { dateStyle: "short", timeStyle: "short" });
}
export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  return (
    <span className={`ticket-badge ticket-status-${status.toLowerCase()}`}>
      {statusLabels[status]}
    </span>
  );
}
export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span className={`ticket-badge ticket-priority-${priority.toLowerCase()}`}>
      {priorityLabels[priority]}
    </span>
  );
}
