import type {
  Person,
  PersonName,
} from "../../../shared/ui/people/people.types";
export interface ManagedUser extends Person {
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
  passwordChangedAt: string | null;
  mfaEnabled: boolean;
  studentProfile: {
    groupId: string;
    membershipVerifiedAt: string | null;
    group: {
      id: string;
      code: string;
      specialty: { id: string; name: string };
    };
  } | null;
  psychologistProfile: {
    userId: string;
    jobTitle: string | null;
    office: string | null;
    isAcceptingTickets: boolean;
    isAcceptingAppointments: boolean;
  } | null;
}
export type NewUser = PersonName & { username: string };
export interface InitialPassword {
  user: ManagedUser;
  initialPassword: string;
}
export interface PasswordReset {
  username: string;
  resetToken: string;
  expiresAt: string;
}
