import { createContext, useContext } from "react";
import type { AuthUser, LoginInput, SessionData } from "../types/auth.types";
interface AuthContextValue {
  user: AuthUser | null;
  status: "loading" | "ready" | "error";
  retry: () => Promise<void>;
  login: (input: LoginInput) => Promise<SessionData>;
  logout: () => Promise<void>;
}
export const AuthContext = createContext<AuthContextValue | null>(null);
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("AuthProvider is missing");
  return value;
}
