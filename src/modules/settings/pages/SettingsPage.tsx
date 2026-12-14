import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { apiError, setSession } from "../../../shared/api/http";
import { roleLabels } from "../../../layouts/config/navigation";
import { useAuth } from "../../auth/context/auth.context";
import { authApi } from "../../auth/api/auth.api";
import SmartTable from "../../../shared/ui/table/SmartTable";
import { Workspace, QueryState, dateText } from "../../../shared/ui/workspace/Workspace";
import { settingsApi, confirmMfaForSettings, type UserSession } from "../api/settings.api";
import { setRecovery } from "../store/recovery";
export default function SettingsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"profile" | "security" | "sessions">("profile");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [setup, setSetup] = useState<{
    uri: string;
    secret: string;
  } | null>(null);
  const sessions = useQuery({
    queryKey: ["settings-sessions", user?.id],
    queryFn: ({ signal }) => settingsApi.sessions(signal),
    enabled: tab === "sessions",
    staleTime: 0,
    gcTime: 0
  });
  if (!user)
    return null;
  const account = user;
  const tabs = [{ id: "profile", label: "Профиль" }, { id: "security", label: "Безопасность" }, { id: "sessions", label: "Сессии" }] as const;
  function displayRecovery(codes: string[]) {
    setRecovery(codes);
    navigate("/security/recovery", { replace: true });
    setSession(null);
  }
  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("newPassword"));
    if (password !== String(form.get("repeat"))) {
      setError("Новые пароли не совпадают.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await settingsApi.changePassword(String(form.get("currentPassword")), password);
      displayRecovery([result.recoveryCode]);
    }
    catch (cause) {
      setError(apiError(cause).message);
    }
    finally {
      setBusy(false);
    }
  }
  async function mfa(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const credentials = { username: account.username, password: String(form.get("password")) };
    setBusy(true);
    setError("");
    try {
      if (!setup) {
        setSetup(await authApi.setupMfa(credentials));
      }
      else {
        // Use the existing controller contract without clearing client state before showing codes.
        const result = await confirmMfaForSettings({ ...credentials, otp: String(form.get("otp")) });
        setSetup(null);
        displayRecovery(result.recoveryCodes);
      }
    }
    catch (cause) {
      setError(apiError(cause).message);
      if (["MFA_SETUP_EXPIRED", "MFA_SETUP_CHANGED"].includes(apiError(cause).code))
        setSetup(null);
    }
    finally {
      setBusy(false);
    }
  }
  async function run(task: () => Promise<unknown>, question: string) {
    if (busy || !window.confirm(question))
      return;
    setBusy(true);
    setError("");
    try {
      await task();
      await qc.invalidateQueries({ queryKey: ["settings-sessions"] });
    }
    catch (cause) {
      setError(apiError(cause).message);
    }
    finally {
      setBusy(false);
    }
  }
  return (<Workspace title="Настройки">
    <div className="nl-ws-tabs">
      {tabs.map(item => <button
        key={item.id}
        disabled={busy}
        aria-pressed={item.id === tab}
        onClick={() => {
          setTab(item.id);
          setError("");
          setSetup(null);
        }}
      >
        {item.label}
      </button>)}
    </div>
    {error && <p role="alert" className="nl-ws-error">
      {error}
    </p>}
    {tab === "profile" && <section className="nl-ws-card">
      <h2>Учётная запись</h2>
      <p>
        <strong>
          {[account.lastName, account.firstName, account.middleName].filter(Boolean).join(" ")}
        </strong>
      </p>
      <p className="nl-ws-muted">Логин:
        {account.username} ·
        {roleLabels[account.role]}
      </p>
      {account.role === "STUDENT" && <Link to="/students/me">Учебный профиль</Link>}
      {account.role === "PSYCHOLOGIST" && <Link to="/psychologists/me">Профиль специалиста</Link>}
      <p className="nl-ws-muted">Изменение ФИО и учётных данных выполняется администратором.</p>
    </section>}
    {tab === "security" && <>
      <section className="nl-ws-card">
        <h2>Смена пароля</h2>
        <form className="nl-ws-form" onSubmit={event => void changePassword(event)}>
          <label>Текущий пароль
            <input
              name="currentPassword"
              type="password"
              autoComplete="current-password"
              required
              maxLength={128}
            />
          </label>
          <label>Новый пароль
            <input
              name="newPassword"
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={128}
            />
          </label>
          <label>Повторите новый пароль
            <input
              name="repeat"
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={128}
            />
          </label>
          <p className="nl-ws-muted">После смены пароля все сессии будут завершены. Будет выдан новый код восстановления пароля.</p>
          <button
            type="submit"
            disabled={busy}
            className="nl-ws-primary"
          >Изменить пароль</button>
        </form>
      </section>
      <section className="nl-ws-card">
        <h2>Двухфакторная авторизация</h2>
        <p>
          {account.mfaEnabled ? "Google Authenticator подключён." : "Дополнительная защита ещё не подключена."}
        </p>
        {!account.mfaEnabled && <form
          className="nl-ws-form"
          key={setup ? "confirm" : "setup"}
          onSubmit={event => void mfa(event)}
        >
          {setup && <>
            <QRCodeSVG
              value={setup.uri}
              size={180}
              marginSize={2}
            />
            <code className="nl-ws-secret">
              {setup.secret}
            </code>
            <p className="nl-ws-muted">Отсканируйте QR и введите код приложения.</p>
          </>}
          <label>Пароль
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
              maxLength={128}
            />
          </label>
          {setup && <label>Код приложения
            <input
              name="otp"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              required
              maxLength={6}
            />
          </label>}
          <button
            className="nl-ws-primary"
            type="submit"
            disabled={busy}
          >
            {setup ? "Подтвердить" : "Подключить Authenticator"}
          </button>
          {setup && <button
            type="button"
            disabled={busy}
            onClick={() => setSetup(null)}
          >Начать заново</button>}
        </form>}
        {account.mfaEnabled && <p className="nl-ws-muted">Отключение MFA и перевыпуск резервных кодов не предусмотрены текущим API.</p>}
      </section>
    </>}
    {tab === "sessions" && <>
      <div className="nl-ws-toolbar">
        <button disabled={busy} onClick={() => void sessions.refetch()}>Обновить</button>
        <button
          disabled={busy}
          onClick={() => void run(settingsApi.logoutAll, "Завершить все сессии, включая текущую?")}
        >Выйти со всех устройств</button>
      </div>
      <QueryState
        pending={sessions.isPending}
        error={sessions.error}
        retry={() => void sessions.refetch()}
      />
      {sessions.data && !sessions.isError && <SmartTable<UserSession>
        data={sessions.data}
        mode="basic"
        columns={[
          {
            field: "deviceName",
            header: "Устройство",
            render: row => <span>
              {row.deviceName ?? "Неизвестное устройство"}
              {row.current && <strong> · Текущая</strong>}
            </span>
          },
          { field: "createdAt", header: "Создана", render: row => dateText(row.createdAt) },
          { field: "lastUsedAt", header: "Активность", render: row => dateText(row.lastUsedAt) },
          { field: "expiresAt", header: "Истекает", render: row => dateText(row.expiresAt) },
          {
            key: "action",
            header: "Действие",
            render: row => <button
              disabled={busy}
              onClick={() => void run(() => settingsApi.revoke(row.id, row.current), row.current ? "Выйти из текущей сессии?" : "Завершить сессию?")}
            >Завершить</button>
          },
        ]}
      />}
    </>}
  </Workspace>);
}
