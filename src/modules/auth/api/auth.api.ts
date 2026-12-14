import {
  http,
  publicHttp,
  setSession,
  withSessionLock,
  type ApiSuccess,
} from "../../../shared/api/http";
import type {
  AuthUser,
  Credentials,
  LoginInput,
  RegisterInput,
  RegistrationOptions,
  ResetPasswordInput,
  SessionData,
} from "../types/auth.types";
export const authApi = {
  async registrationOptions() {
    return (
      await publicHttp.get<ApiSuccess<RegistrationOptions>>(
        "/auth/registration-options",
      )
    ).data.data;
  },
  async register(input: RegisterInput) {
    return (
      await publicHttp.post<
        ApiSuccess<{ user: AuthUser; recoveryCode: string }>
      >("/auth/register", input)
    ).data.data;
  },
  async login(input: LoginInput) {
    return withSessionLock(async () => {
      const result = (
        await publicHttp.post<ApiSuccess<SessionData>>("/auth/login", input)
      ).data.data;
      setSession(result);
      return result;
    });
  },
  async me() {
    return (await http.get<ApiSuccess<AuthUser>>("/auth/me")).data.data;
  },
  async logout() {
    return withSessionLock(async () => {
      await publicHttp.post("/auth/logout");
      setSession(null);
    });
  },
  async setupMfa(input: Credentials) {
    return (
      await publicHttp.post<ApiSuccess<{ secret: string; uri: string }>>(
        "/auth/mfa/setup",
        input,
      )
    ).data.data;
  },
  async confirmMfa(input: Credentials & { otp: string }) {
    return withSessionLock(async () => {
      const result = (
        await publicHttp.post<ApiSuccess<{ recoveryCodes: string[] }>>(
          "/auth/mfa/confirm",
          input,
        )
      ).data.data;
      setSession(null);
      return result;
    });
  },
  async resetPassword(input: ResetPasswordInput) {
    return withSessionLock(async () => {
      const result = (
        await publicHttp.post<ApiSuccess<{ recoveryCode: string }>>(
          "/auth/reset-password",
          input,
        )
      ).data.data;
      setSession(null);
      return result;
    });
  },
};
