import type { ReactNode } from "react";
import { useLocation } from "react-router";
import { useAuth } from "../context/auth.context";
export default function AuthGate({ children }: {
  children: ReactNode;
}) {
  const { status, retry } = useAuth();
  const { pathname } = useLocation();
  if (pathname === "/anonymous" || pathname === "/security/recovery")
    return <>
      {children}
    </>;
  if (status === "loading")
    return <main className="boot">
      <span className="spinner" />
      <p>Восстанавливаем сессию…</p>
    </main>;
  if (status === "error")
    return <main className="boot">
      <h1>Не удалось подключиться</h1>
      <p>Проверьте подключение к серверу.</p>
      <button className="primary" onClick={() => void retry()}>Повторить</button>
    </main>;
  return children;
}
