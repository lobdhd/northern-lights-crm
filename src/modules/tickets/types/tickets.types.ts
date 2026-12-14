import type { Priority } from "../../categories/types/categories.types";
export const statusLabels = {
  NEW: "Новое",
  IN_PROGRESS: "В работе",
  WAITING_FOR_USER: "Ожидает ответа",
  RESOLVED: "Решено",
  CLOSED: "Закрыто",
  REOPENED: "Открыто повторно",
} as const;
export const typeLabels = {
  CONSULTATION: "Консультация",
  INCIDENT_REPORT: "Сообщение об инциденте",
  SUPPORT_REQUEST: "Запрос поддержки",
} as const;
export const outcomeLabels = {
  RELEASED: "Возвращено в очередь",
  COMPLETED: "Завершено",
} as const;
export type TicketStatus = keyof typeof statusLabels;
export type TicketType = keyof typeof typeLabels;
export type AssignmentOutcome = keyof typeof outcomeLabels;
export type TicketView = "mine" | "queue" | "assigned" | "admin";
export type Ticket = {
  id: string;
  categoryId: string;
  category: { id: string; code: string; name: string };
  type: TicketType;
  status: TicketStatus;
  priority: Priority;
  urgentRequested: boolean;
  isAnonymous: boolean;
  createdAt: string;
  updatedAt: string;
  triagedAt: string | null;
  resolvedAt: string | null;
  closedAt: string | null;
  subject?: string;
  description?: string;
  assignedPsychologistId?: string | null;
  firstResponseAt?: string | null;
  lastMessageAt?: string | null;
  author?: {
    id: string;
    firstName: string;
    lastName: string;
    middleName: string | null;
  } | null;
};
export type TicketInput = {
  categoryId: string;
  type: TicketType;
  subject: string;
  description: string;
  urgentRequested: boolean;
};
export type TicketFilters = {
  page: number;
  limit: number;
  categoryId?: string | undefined;
  type?: TicketType | undefined;
  status?: TicketStatus | undefined;
  priority?: Priority | undefined;
};
export type Assignment = {
  id: string;
  ticketId: string;
  outcome: AssignmentOutcome;
  assignedAt: string;
  endedAt: string | null;
  ticket: Ticket;
};
export type TicketHistory = {
  id: string;
  fromStatus: TicketStatus | null;
  toStatus: TicketStatus | null;
  fromPriority: Priority | null;
  toPriority: Priority | null;
  createdAt: string;
};
export type TicketNote = {
  id: string;
  ticketId: string;
  psychologistId: string;
  body: string;
  createdAt: string;
  updatedAt: string;
};
export type TicketAction = "claim" | "release" | "resolve" | "close" | "reopen";
