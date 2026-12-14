import { http, publicHttp, getSession, setSession, withSessionLock, type ApiSuccess } from "../../../shared/api/http";
export interface UserSession {
  id: string;
  deviceName: string | null;
  createdAt: string;
  lastUsedAt: string;
  expiresAt: string;
  current: boolean;
}
export const settingsApi = {
  async sessions(signal: AbortSignal) {
    return (await http.get<ApiSuccess<UserSession[]>>("/auth/sessions", { signal })).data.data;
  },
  async revoke(id: string, current: boolean) {
    if (current) {
      await http.get("/auth/me");
      // Serialize invalidation of the refresh cookie against refresh rotation.
      return withSessionLock(async () => {
        const session = getSession();
        if (!session)
          throw new Error("Session expired");
        await publicHttp.delete(`/auth/sessions/${id}`, { headers: { Authorization: `Bearer ${session.accessToken}` } });
        setSession(null);
      });
    }
    await http.delete(`/auth/sessions/${id}`);
  },
  async logoutAll() {
    await http.get("/auth/me");
    return withSessionLock(async () => {
      const session = getSession();
      if (!session)
        throw new Error("Session expired");
      await publicHttp.post("/auth/logout-all", {}, { headers: { Authorization: `Bearer ${session.accessToken}` } });
      setSession(null);
    });
  },
  async changePassword(currentPassword: string, newPassword: string) {
    await http.get("/auth/me");
    return withSessionLock(async () => {
      const session = getSession();
      if (!session)
        throw new Error("Session expired");
      // A 401 here can mean an incorrect current password, not an expired token.
      return (await publicHttp.patch<ApiSuccess<{
        recoveryCode: string;
      }>>("/auth/change-password", { currentPassword, newPassword }, { headers: { Authorization: `Bearer ${session.accessToken}` } })).data.data;
    });
  },
};
export async function confirmMfaForSettings(input: {
  username: string;
  password: string;
  otp: string;
}) {
  return withSessionLock(async () => {
    return (await publicHttp.post<ApiSuccess<{
      recoveryCodes: string[];
    }>>("/auth/mfa/confirm", input)).data.data;
  });
}
