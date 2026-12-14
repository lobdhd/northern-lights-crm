import {
  listPeople,
  getPerson,
  patchPerson,
  postPerson,
} from "../../../shared/ui/people/people.api";
import type {
  ListParams,
  PersonName,
} from "../../../shared/ui/people/people.types";
import type { UserStatus } from "../../auth/types/auth.types";
import type {
  ManagedUser,
  NewUser,
  InitialPassword,
  PasswordReset,
} from "../types/users.types";
export const usersApi = {
  list: (p: ListParams, signal?: AbortSignal) =>
    listPeople<ManagedUser>("/users", p, signal),
  get: (id: string, signal?: AbortSignal) =>
    getPerson<ManagedUser>(`/users/${id}`, signal),
  create: (input: NewUser) => postPerson<InitialPassword>("/users", input),
  update: (id: string, input: PersonName) =>
    patchPerson<ManagedUser>(`/users/${id}`, input),
  status: (id: string, status: UserStatus) =>
    patchPerson<ManagedUser>(`/users/${id}/status`, { status }),
  revoke: (id: string) =>
    postPerson<{ revokedCount: number }>(`/users/${id}/revoke-sessions`),
  passwordReset: (id: string) =>
    postPerson<PasswordReset>(`/users/${id}/password-reset`, {
      identityVerified: true,
    }),
};
