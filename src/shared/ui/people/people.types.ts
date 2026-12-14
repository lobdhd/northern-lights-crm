import type {
  UserRole,
  UserStatus,
} from "../../../modules/auth/types/auth.types";
export interface PersonName {
  firstName: string;
  lastName: string;
  middleName: string | null;
}
export interface Person extends PersonName {
  id: string;
  username: string;
  role: UserRole;
  status: UserStatus;
}
export interface ListParams {
  search: string;
  page: number;
  limit: number;
  sortBy?: string | undefined;
  sortOrder?: "asc" | "desc" | undefined;
  status?: UserStatus | undefined;
  role?: UserRole | undefined;
  groupId?: string | undefined;
  specialtyId?: string | undefined;
  verified?: "true" | "false" | undefined;
  isAcceptingTickets?: "true" | "false" | undefined;
  isAcceptingAppointments?: "true" | "false" | undefined;
}
export const defaultList: ListParams = {
  search: "",
  page: 1,
  limit: 20,
  sortBy: "lastName",
  sortOrder: "asc",
};
export const personName = (p: PersonName) =>
  [p.lastName, p.firstName, p.middleName].filter(Boolean).join(" ");
export const statusLabels: Record<UserStatus, string> = {
  ACTIVE: "Активен",
  BLOCKED: "Заблокирован",
  ARCHIVED: "В архиве",
};
export const roles: Record<UserRole, string> = {
  ADMIN: "Администратор",
  PSYCHOLOGIST: "Психолог",
  STUDENT: "Студент",
};
export function dateLabel(value: string | null) {
  return value
    ? new Date(value).toLocaleString("ru-RU", {
        dateStyle: "short",
        timeStyle: "short",
      })
    : "—";
}
export function cleanParams(params: ListParams) {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== "",
    ),
  );
}
