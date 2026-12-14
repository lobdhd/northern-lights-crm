export const appointmentLabels = {
  PENDING: "Ожидает подтверждения",
  CONFIRMED: "Подтверждена",
  COMPLETED: "Завершена",
  CANCELLED: "Отменена",
  NO_SHOW: "Неявка"
} as const;
export type AppointmentStatus = keyof typeof appointmentLabels;
export type SlotStatus = "AVAILABLE" | "BLOCKED";
export interface PersonName {
  firstName: string;
  lastName: string;
  middleName: string | null;
}
export interface Slot {
  id: string;
  psychologistId: string;
  startsAt: string;
  endsAt: string;
  psychologist: {
    jobTitle: string | null;
    office: string | null;
    user: PersonName;
  };
}
export interface ScheduleSlot extends Slot {
  status: SlotStatus;
  activeAppointment: {
    id: string;
    status: AppointmentStatus;
  } | null;
}
export interface Appointment {
  id: string;
  slotId: string;
  status: AppointmentStatus;
  slot: Slot;
  requester?: PersonName;
  createdAt: string;
}
export type AppointmentAction = "confirm" | "cancel" | "complete" | "no-show";
export interface Filter {
  page: number;
  limit: number;
  from?: string | undefined;
  to?: string | undefined;
  psychologistId?: string | undefined;
  status?: string | undefined;
}
