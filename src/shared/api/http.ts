import axios from "axios";
import type { SessionData } from "../../modules/auth/types/auth.types";
export interface ApiSuccess<T> {
  success: true;
  data: T;
}
export interface ApiFailure {
  success: false;
  error: {
    code: string;
    message: string;
    issues?: { path: (string | number)[]; message: string }[];
  };
}
export const publicHttp = axios.create({
  baseURL: "/api/v1",
  withCredentials: true,
  timeout: 20_000,
});
export const http = axios.create({
  baseURL: "/api/v1",
  withCredentials: true,
  timeout: 20_000,
});
let session: SessionData | null = null;
let pendingRefresh: Promise<SessionData> | null = null;
let generation = 0;
const listeners = new Set<() => void>();
export function getSession() {
  return session;
}
export function subscribeSession(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export function setSession(value: SessionData | null) {
  generation++;
  session = value;
  listeners.forEach((listener) => listener());
}
export function apiError(error: unknown): { code: string; message: string } {
  if (axios.isAxiosError<ApiFailure>(error)) {
    const detail = error.response?.data?.error;
    if (detail?.message) return { code: detail.code, message: detail.message };
    if (error.response?.status === 429)
      return {
        code: "RATE_LIMITED",
        message: "Слишком много запросов. Попробуйте позже.",
      };
    if (!error.response)
      return {
        code: "NETWORK_ERROR",
        message: "Не удалось связаться с сервером. Попробуйте ещё раз.",
      };
  }
  return {
    code: "UNKNOWN_ERROR",
    message: "Не удалось выполнить запрос. Попробуйте ещё раз.",
  };
}
// Serialize refresh rotation across same-origin tabs where Web Locks is available.
export async function withSessionLock<T>(task: () => Promise<T>): Promise<T> {
  return typeof navigator !== "undefined" && navigator.locks
    ? navigator.locks.request("northern-lights-session", task)
    : task();
}
export function refreshSession(): Promise<SessionData> {
  if (pendingRefresh) return pendingRefresh;
  const currentGeneration = generation;
  pendingRefresh = withSessionLock(async () => {
    if (currentGeneration !== generation) {
      if (session) return session;
      throw new Error("Session changed");
    }
    try {
      const response =
        await publicHttp.post<ApiSuccess<SessionData>>("/auth/refresh");
      if (generation !== currentGeneration) throw new Error("Session changed");
      setSession(response.data.data);
      return response.data.data;
    } catch (error) {
      if (
        currentGeneration === generation &&
        axios.isAxiosError(error) &&
        error.response?.status === 401
      )
        setSession(null);
      throw error;
    }
  }).finally(() => {
    pendingRefresh = null;
  });
  return pendingRefresh;
}
http.interceptors.request.use((config) => {
  const tracked = config as typeof config & { _userId?: string };
  if (session) {
    tracked._userId = session.user.id;
    config.headers.set("Authorization", `Bearer ${session.accessToken}`);
  }
  return config;
});
http.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (
      !axios.isAxiosError(error) ||
      error.response?.status !== 401 ||
      !error.config ||
      !session
    )
      throw error;
    const config = error.config as typeof error.config & {
      _retried?: boolean;
      _userId?: string;
    };
    if (config._retried || config._userId !== session.user.id) throw error;
    config._retried = true;
    const requested = config.headers.get("Authorization");
    if (requested === `Bearer ${session.accessToken}`) await refreshSession();
    const current = getSession();
    if (!current || current.user.id !== config._userId) throw error;
    config.headers.set("Authorization", `Bearer ${current.accessToken}`);
    return http.request(config);
  },
);
