import { http, type ApiSuccess } from "../../../shared/api/http";
import type { CatalogPage } from "../../../shared/ui/catalog/catalog.types";
import type { Appointment, AppointmentAction, Filter, ScheduleSlot, Slot, SlotStatus } from "../types/appointments.types";
async function list<T>(path: string, params: Filter, signal: AbortSignal) {
  return (await http.get<ApiSuccess<CatalogPage<T>>>(`/appointments/${path}`, { params, signal })).data.data;
}
export const appointmentsApi = {
  available: (params: Filter, signal: AbortSignal) => list<Slot>("slots/available", params, signal),
  schedule: (scope: "mine" | "admin", params: Filter, signal: AbortSignal) => list<ScheduleSlot>(`slots/${scope}`, params, signal),
  list: (scope: "mine" | "managed" | "admin", params: Filter, signal: AbortSignal) => list<Appointment>(scope, params, signal),
  async createSlot(input: {
    psychologistId?: string;
    startsAt: string;
    endsAt: string;
  }) {
    return (await http.post<ApiSuccess<ScheduleSlot>>("/appointments/slots", input)).data.data;
  },
  async slotStatus(id: string, status: SlotStatus) {
    return (await http.patch<ApiSuccess<ScheduleSlot>>(`/appointments/slots/${id}/status`, { status })).data.data;
  },
  async book(slotId: string) {
    return (await http.post<ApiSuccess<Appointment>>("/appointments", { slotId })).data.data;
  },
  async action(id: string, action: AppointmentAction) {
    return (await http.post<ApiSuccess<Appointment>>(`/appointments/${id}/${action}`, {})).data.data;
  },
};
