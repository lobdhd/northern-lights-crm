import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { QRCodeSVG } from "qrcode.react";
import { FiArrowRight, FiArrowLeft, FiShield } from "react-icons/fi";
import { authApi } from "../api/auth.api";
import { useAuth } from "../context/auth.context";
import { apiError } from "../../../shared/api/http";
import { Field, FormError } from "../components/AuthFields";
import RecoveryCodes from "../components/RecoveryCodes";
type Stage = "login" | "otp" | "setup" | "confirm" | "codes";
export default function LoginPage() {
  const { login } = useAuth();
  const [stage, setStage] = useState<Stage>("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [backup, setBackup] = useState(false);
  const [setup, setSetup] = useState<{ secret: string; uri: string } | null>(
    null,
  );
  const [codes, setCodes] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  function back() {
    setStage("login");
    setPassword("");
    setOtp("");
    setBackup(false);
    setSetup(null);
    setCodes([]);
    setError("");
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const credentials = { username: username.trim().toLowerCase(), password };
    try {
      if (stage === "setup") {
        setSetup(await authApi.setupMfa(credentials));
        setOtp("");
        setStage("confirm");
      } else if (stage === "confirm") {
        const data = await authApi.confirmMfa({ ...credentials, otp });
        setCodes(data.recoveryCodes);
        setSetup(null);
        setPassword("");
        setOtp("");
        setStage("codes");
      } else {
        await login({
          ...credentials,
          ...(stage === "otp"
            ? backup
              ? { recoveryCode: otp.trim().toLowerCase() }
              : { otp }
            : {}),
        });
        setPassword("");
        setOtp("");
      }
    } catch (cause) {
      const detail = apiError(cause);
      if (stage === "login" && detail.code === "MFA_SETUP_REQUIRED") {
        setStage("setup");
        setOtp("");
      } else if (
        (stage === "login" || stage === "otp") &&
        detail.code === "MFA_REQUIRED"
      ) {
        setStage("otp");
        setOtp("");
      } else if (stage === "confirm" && detail.code === "MFA_SETUP_EXPIRED") {
        setSetup(null);
        setOtp("");
        setStage("setup");
        setError(detail.message);
      } else setError(detail.message);
    } finally {
      setBusy(false);
    }
  }
  if (stage === "codes")
    return (
      <RecoveryCodes
        codes={codes}
        title="Защита подключена"
        description="Сохраните резервные одноразовые коды. Для входа используйте новый код из приложения, а не только что подтверждённый."
        onContinue={back}
      />
    );
  return (
    <section className="auth-panel">
      {stage !== "login" && (
        <button
          type="button"
          className="back-link"
          disabled={busy}
          onClick={back}
        >
          <FiArrowLeft /> К началу входа
        </button>
      )}
      <div className="form-icon">
        {stage === "login" ? <FiArrowRight /> : <FiShield />}
      </div>
      <h1>
        {stage === "login"
          ? "С возвращением"
          : stage === "otp"
            ? "Подтвердите вход"
            : "Защитите аккаунт"}
      </h1>
      <p className="muted">
        {stage === "login"
          ? "Войдите в свой личный кабинет Northern Lights."
          : stage === "otp"
            ? "Введите код из Google Authenticator или резервный код."
            : "Для вашего аккаунта требуется двухфакторная авторизация."}
      </p>
      <form className="auth-form" onSubmit={submit}>
        {stage === "login" && (
          <>
            <Field
              label="Имя пользователя"
              placeholder="Ваш логин"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
              minLength={3}
              maxLength={80}
              pattern={"[A-Za-z0-9._\\-]+"}
              disabled={busy}
            />
            <Field
              label="Пароль"
              placeholder="Введите пароль"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
              maxLength={128}
              disabled={busy}
            />
            <div className="form-right">
              <Link to="/reset-password">Забыли пароль?</Link>
            </div>
          </>
        )}
        {stage === "setup" && (
          <div className="notice">
            Установите Google Authenticator на телефон. Затем получите QR-код
            для подключения аккаунта. Интернет для генерации кодов не нужен.
          </div>
        )}
        {stage === "confirm" && setup && (
          <>
            <div className="qr">
              <QRCodeSVG
                value={setup.uri}
                size={178}
                level="M"
                marginSize={2}
              />
            </div>
            <p className="muted">
              Отсканируйте QR-код. Для ручной настройки используйте ключ:
            </p>
            <code className="secret-code">{setup.secret}</code>
          </>
        )}
        {(stage === "otp" || stage === "confirm") && (
          <Field
            label={backup ? "Резервный код" : "Код из приложения"}
            value={otp}
            onChange={(e) =>
              setOtp(
                backup
                  ? e.target.value.trim()
                  : e.target.value.replace(/\D/g, "").slice(0, 6),
              )
            }
            placeholder={backup ? "32 шестнадцатеричных символа" : "000000"}
            autoComplete="one-time-code"
            inputMode={backup ? "text" : "numeric"}
            pattern={backup ? "[a-fA-F0-9]{32}" : "[0-9]{6}"}
            maxLength={backup ? 32 : 6}
            required
            disabled={busy}
          />
        )}
        {stage === "otp" && (
          <button
            type="button"
            className="text-link"
            disabled={busy}
            onClick={() => {
              setBackup((v) => !v);
              setOtp("");
              setError("");
            }}
          >
            {backup
              ? "Использовать код приложения"
              : "Использовать резервный код"}
          </button>
        )}
        <FormError message={error} />
        <button className="primary" disabled={busy} type="submit">
          {busy
            ? "Подождите…"
            : stage === "login"
              ? "Войти"
              : stage === "setup"
                ? "Получить QR-код"
                : "Подтвердить"}
          <FiArrowRight />
        </button>
      </form>
      {stage === "login" && (
        <p className="auth-bottom">
          Нет аккаунта? <Link to="/register">Зарегистрироваться</Link>
        </p>
      )}
    </section>
  );
}
