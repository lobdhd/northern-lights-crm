export type UserRole = "STUDENT" | "PSYCHOLOGIST" | "ADMIN";
export type UserStatus = "ACTIVE" | "BLOCKED" | "ARCHIVED";
export interface AuthUser {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  middleName: string | null;
  role: UserRole;
  status: UserStatus;
  studentProfile: {
    groupId: string;
    membershipVerifiedAt: string | null;
  } | null;
  mfaEnabled: boolean;
}
export interface SessionData {
  accessToken: string;
  expiresIn: number;
  user: AuthUser;
}
export interface LoginInput {
  username: string;
  password: string;
  otp?: string;
  recoveryCode?: string;
}
export interface RegistrationOptions {
  policyVersion: string;
  groups: {
    id: string;
    code: string;
    specialty: { id: string; name: string };
  }[];
}
export interface RegisterInput {
  username: string;
  password: string;
  firstName: string;
  lastName: string;
  middleName?: string;
  groupId: string;
  acceptPersonalData: true;
  acceptPrivacyPolicy: true;
  acceptTerms: true;
  policyVersion: string;
}
export interface Credentials {
  username: string;
  password: string;
}
export type ResetPasswordInput = { username: string; newPassword: string } & (
  | { recoveryCode: string; resetToken?: never }
  | { resetToken: string; recoveryCode?: never }
);
