import type { Ticket } from "../../tickets/types/tickets.types";
export interface AnonymousSession {
  ticketId: string;
  sessionToken: string;
  expiresAt: string;
  expiresIn: number;
}
export interface CreateAnonymousResult extends Omit<AnonymousSession, "ticketId"> {
  ticket: Ticket;
  recoverySecret: string;
}
