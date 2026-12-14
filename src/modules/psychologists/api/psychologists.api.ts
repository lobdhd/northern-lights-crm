import {
  listPeople,
  getPerson,
  patchPerson,
} from "../../../shared/ui/people/people.api";
import type { ListParams } from "../../../shared/ui/people/people.types";
import type {
  Psychologist,
  DirectoryPsychologist,
  Availability,
  ProfileInput,
  Workload,
} from "../types/psychologists.types";
export const psychologistsApi = {
  list: (p: ListParams, signal?: AbortSignal) =>
    listPeople<Psychologist>("/psychologists", p, signal),
  available: ({ search, page, limit }: ListParams, signal?: AbortSignal) =>
    listPeople<DirectoryPsychologist>(
      "/psychologists/available",
      { search, page, limit },
      signal,
    ),
  get: (id: string, signal?: AbortSignal) =>
    getPerson<Psychologist>(`/psychologists/${id}`, signal),
  me: (signal?: AbortSignal) =>
    getPerson<Psychologist>("/psychologists/me", signal),
  workload: (signal?: AbortSignal) =>
    getPerson<Workload>("/psychologists/me/workload", signal),
  update: (id: string, data: ProfileInput) =>
    patchPerson<Psychologist>(`/psychologists/${id}`, data),
  availability: (id: string, data: Availability) =>
    patchPerson<Psychologist>(`/psychologists/${id}/availability`, data),
  updateMe: (bio: string | null) =>
    patchPerson<Psychologist>("/psychologists/me", { bio }),
  myAvailability: (data: Availability) =>
    patchPerson<Psychologist>("/psychologists/me/availability", data),
};
