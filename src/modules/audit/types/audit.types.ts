import type { UserRole } from "../../auth/types/auth.types";
export const targetLabels = {
  User: "Пользователь",
  Specialty: "Специальность",
  StudentGroup: "Группа",
  StudentProfile: "Студент",
  PsychologistProfile: "Психолог",
  TicketCategory: "Категория",
  AppointmentSlot: "Слот"
} as const;
export const outcomeLabels = { SUCCESS: "Успешно", DENIED: "Отказано", FAILURE: "Ошибка" } as const;
export interface AuditLog {
  id: string;
  actorUserId: string | null;
  actorUser: {
    id: string;
    username: string;
    firstName: string;
    lastName: string;
    middleName: string | null;
    role: UserRole;
  } | null;
  action: string;
  targetType: keyof typeof targetLabels;
  targetId: string | null;
  outcome: keyof typeof outcomeLabels;
  createdAt: string;
}
export interface AuditFilter {
  page: number;
  limit: number;
  actorUserId?: string | undefined;
  targetId?: string | undefined;
  targetType?: string | undefined;
  action?: string | undefined;
  outcome?: string | undefined;
  from?: string | undefined;
  to?: string | undefined;
}
