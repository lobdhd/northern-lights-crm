import { useQuery } from "@tanstack/react-query";
import { ticketsApi } from "../api/tickets.api";
import type { TicketFilters, TicketView } from "../types/tickets.types";
export function useTickets(
  actor: string,
  view: TicketView,
  filters: TicketFilters,
) {
  return useQuery({
    queryKey: ["tickets", actor, view, filters],
    enabled: !!actor,
    queryFn: ({ signal }) => ticketsApi.list(view, filters, signal),
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: true,
    refetchInterval: view === "queue" || view === "assigned" ? 15000 : false,
  });
}
