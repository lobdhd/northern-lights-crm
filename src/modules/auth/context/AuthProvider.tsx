import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { useLocation } from "react-router";
import { getSession, refreshSession, subscribeSession } from "../../../shared/api/http";
import { AuthContext } from "./auth.context";
import { authApi } from "../api/auth.api";
export function AuthProvider({ children }: {
  children: ReactNode;
}) {
  const { pathname } = useLocation();
  const anonymous = pathname === "/anonymous";
  const session = useSyncExternalStore(subscribeSession, getSession);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const queryClient = useQueryClient();
  useEffect(() => {
    if (anonymous)
      return;
    let active = true;
    void refreshSession().then(() => {
      if (active)
        setStatus("ready");
    }).catch((error: unknown) => {
      if (active)
        setStatus(axios.isAxiosError(error) && error.response?.status === 401 ? "ready" : "error");
    });
    return () => { active = false; };
  }, [anonymous]);
  // Remove cached private data on account change or sign-out.
  const userId = session?.user.id;
  useEffect(() => { queryClient.clear(); }, [queryClient, userId]);
  const retry = async () => {
    setStatus("loading");
    try {
      await refreshSession();
      setStatus("ready");
    }
    catch (error) {
      setStatus(axios.isAxiosError(error) && error.response?.status === 401 ? "ready" : "error");
    }
  };
  return <AuthContext.Provider
    value={{ user: session?.user ?? null, status, retry, login: authApi.login, logout: authApi.logout }}
  >
    {children}
  </AuthContext.Provider>;
}
