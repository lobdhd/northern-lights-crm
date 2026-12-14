import { http, type ApiSuccess } from "../../../shared/api/http";
import type { CatalogPage } from "../../../shared/ui/catalog/catalog.types";
import type { Priority } from "../../categories/types/categories.types";
import type {
  Ticket,
  TicketView,
  TicketInput,
  TicketFilters,
  Assignment,
  AssignmentOutcome,
  TicketHistory,
  TicketNote,
  TicketAction,
} from "../types/tickets.types";
async function get<T>(path: string, signal?: AbortSignal, params?: object) {
  return (
    await http.get<ApiSuccess<T>>(path, {
      ...(signal ? { signal } : {}),
      ...(params ? { params } : {}),
    })
  ).data.data;
}
export const ticketsApi = {
  list: (view: TicketView, params: TicketFilters, signal?: AbortSignal) =>
    get<CatalogPage<Ticket>>(`/tickets/${view}`, signal, params),
  detail: (id: string, admin: boolean, signal?: AbortSignal) =>
    get<Ticket>(`/tickets/${admin ? "admin/" : ""}${id}`, signal),
  assignments: (
    params: {
      page: number;
      limit: number;
      outcome?: AssignmentOutcome | undefined;
    },
    signal?: AbortSignal,
  ) =>
    get<CatalogPage<Assignment>>(
      "/tickets/assignments/history",
      signal,
      params,
    ),
  history: (id: string, page: number, signal?: AbortSignal) =>
    get<CatalogPage<TicketHistory>>(`/tickets/${id}/history`, signal, {
      page,
      limit: 20,
    }),
  notes: (id: string, page: number, signal?: AbortSignal) =>
    get<CatalogPage<TicketNote>>(`/tickets/${id}/notes`, signal, {
      page,
      limit: 20,
    }),
  async create(input: TicketInput) {
    return (await http.post<ApiSuccess<Ticket>>("/tickets", input)).data.data;
  },
  async action(id: string, action: TicketAction) {
    return (await http.post<ApiSuccess<Ticket>>(`/tickets/${id}/${action}`, {}))
      .data.data;
  },
  async status(id: string, status: "IN_PROGRESS" | "WAITING_FOR_USER") {
    return (
      await http.patch<ApiSuccess<Ticket>>(`/tickets/${id}/status`, { status })
    ).data.data;
  },
  async priority(id: string, priority: Priority) {
    return (
      await http.patch<ApiSuccess<Ticket>>(`/tickets/${id}/priority`, {
        priority,
      })
    ).data.data;
  },
  async note(id: string, body: string) {
    return (
      await http.post<ApiSuccess<TicketNote>>(`/tickets/${id}/notes`, { body })
    ).data.data;
  },
};
