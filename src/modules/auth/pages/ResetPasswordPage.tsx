import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { FiArrowLeft, FiKey } from "react-icons/fi";
import { authApi } from "../api/auth.api";
import { Field, FormError } from "../components/AuthFields";
import RecoveryCodes from "../components/RecoveryCodes";
import { apiError } from "../../../shared/api/http";
export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [secret, setSecret] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [adminToken, setAdminToken] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [recovery, setRecovery] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    if (password !== repeat) {
      setError("Пароли не совпадают.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const data = await authApi.resetPassword({
        username: username.trim().toLowerCase(),
        newPassword: password,
        ...(adminToken
          ? { resetToken: secret.trim() }
          : { recoveryCode: secret.trim() }),
      });
      setRecovery(data.recoveryCode);
      setSecret("");
      setPassword("");
      setRepeat("");
    } catch (cause) {
      setError(apiError(cause).message);
    } finally {
      setBusy(false);
    }
  }
  if (recovery)
    return (
      <RecoveryCodes
        codes={[recovery]}
        title="Пароль изменён"
        description="Сохраните новый код восстановления. Предыдущий код больше не действует."
        onContinue={() => navigate("/login", { replace: true })}
      />
    );
  return (
    <section className="auth-panel">
      <Link className="back-link" to="/login">
        <FiArrowLeft /> Ко входу
      </Link>
      <div className="form-icon">
        <FiKey />
      </div>
      <h1>Восстановление пароля</h1>
      <p className="muted">
        Используйте код, полученный при регистрации, или одноразовый токен
        администратора.
      </p>
      <form className="auth-form" onSubmit={submit}>
        <Field
          label="Имя пользователя"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
          minLength={3}
          maxLength={80}
          autoComplete="username"
        />
        <Field
          label={
            adminToken ? "Токен администратора" : "Код восстановления пароля"
          }
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
          type="password"
          required
          minLength={43}
          maxLength={43}
          pattern={"[A-Za-z0-9_\\-]{43}"}
          autoComplete="off"
        />
        <button
          type="button"
          className="text-link"
          onClick={() => {
            setAdminToken((v) => !v);
            setSecret("");
          }}
          disabled={busy}
        >
          {adminToken
            ? "Использовать свой код"
            : "У меня есть токен администратора"}
        </button>
        <Field
          label="Новый пароль"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={12}
          maxLength={128}
          autoComplete="new-password"
        />
        <Field
          label="Повторите пароль"
          type="password"
          value={repeat}
          onChange={(e) => setRepeat(e.target.value)}
          required
          minLength={12}
          maxLength={128}
          autoComplete="new-password"
        />
        <FormError message={error} />
        <button type="submit" className="primary" disabled={busy}>
          {busy ? "Сохраняем…" : "Изменить пароль"}
        </button>
      </form>
    </section>
  );
}
