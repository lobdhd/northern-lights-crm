import {
  listPeople,
  getPerson,
  patchPerson,
} from "../../../shared/ui/people/people.api";
import type { ListParams } from "../../../shared/ui/people/people.types";
import type { Student } from "../types/students.types";
export const studentsApi = {
  list: (p: ListParams, signal?: AbortSignal) =>
    listPeople<Student>("/students", p, signal),
  get: (id: string, signal?: AbortSignal) =>
    getPerson<Student>(`/students/${id}`, signal),
  me: (signal?: AbortSignal) => getPerson<Student>("/students/me", signal),
  transfer: (id: string, groupId: string) =>
    patchPerson<Student>(`/students/${id}/group`, { groupId }),
  verify: (id: string, verified: boolean) =>
    patchPerson<Student>(`/students/${id}/verification`, { verified }),
};
