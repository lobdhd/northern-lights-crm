import { publicHttp, type ApiSuccess } from "../../../shared/api/http";
import type { CatalogPage } from "../../../shared/ui/catalog/catalog.types";
import type { Ticket, TicketHistory, TicketInput } from "../../tickets/types/tickets.types";
import type { AnonymousSession, CreateAnonymousResult } from "../types/anonymous.types";
function headers(token: string) {
  return { Authorization: `Bearer ${token}` };
}
export const anonymousApi = {
  async policy(signal: AbortSignal) {
    return (await publicHttp.get<ApiSuccess<{
      policyVersion: string;
    }>>("/anonymous/policy", { signal })).data.data;
  },
  async create(input: TicketInput & {
    policyVersion: string;
    policyAccepted: true;
  }) {
    return (await publicHttp.post<ApiSuccess<CreateAnonymousResult>>("/anonymous/tickets", input)).data.data;
  },
  async recover(ticketId: string, recoverySecret: string) {
    return (await publicHttp.post<ApiSuccess<AnonymousSession>>("/anonymous/sessions", { ticketId, recoverySecret })).data.data;
  },
  async ticket(session: AnonymousSession, signal: AbortSignal) {
    return (await publicHttp.get<ApiSuccess<Ticket>>(`/anonymous/tickets/${session.ticketId}`, { headers: headers(session.sessionToken), signal })).data.data;
  },
  async history(session: AnonymousSession, page: number, limit: number, signal: AbortSignal) {
    return (await publicHttp.get<ApiSuccess<CatalogPage<TicketHistory>>>(`/anonymous/tickets/${session.ticketId}/history`, {
      headers: headers(session.sessionToken), params: { page, limit }, signal,
    })).data.data;
  },
  async action(session: AnonymousSession, action: "close" | "reopen") {
    return (await publicHttp.post<ApiSuccess<Ticket>>(`/anonymous/tickets/${session.ticketId}/${action}`, {}, { headers: headers(session.sessionToken) })).data.data;
  },
  async logout(session: AnonymousSession) {
    await publicHttp.delete("/anonymous/sessions/current", { headers: headers(session.sessionToken) });
  },
};
