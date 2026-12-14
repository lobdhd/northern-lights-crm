import { useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { FiArrowLeft, FiArrowRight, FiUserPlus } from "react-icons/fi";
import { authApi } from "../api/auth.api";
import { Field, FormError } from "../components/AuthFields";
import RecoveryCodes from "../components/RecoveryCodes";
import { apiError } from "../../../shared/api/http";

const policies = [
  {
    label: "Согласие на обработку персональных данных",
    url: import.meta.env.VITE_PERSONAL_DATA_URL as string | undefined,
  },
  {
    label: "Политика конфиденциальности",
    url: import.meta.env.VITE_PRIVACY_POLICY_URL as string | undefined,
  },
  {
    label: "Условия использования",
    url: import.meta.env.VITE_TERMS_URL as string | undefined,
  },
];
const policiesReady = policies.every((policy) => Boolean(policy.url));

const steps = [
  {
    label: "О вас",
    description: "Первый шаг к поддержке. Регистрация доступна студентам.",
  },
  {
    label: "Аккаунт",
    description: "Придумайте логин и пароль и выберите свою группу.",
  },
  {
    label: "Согласия",
    description:
      "Последний шаг: ознакомьтесь с документами и подтвердите согласие.",
  },
];
const LAST_STEP = steps.length - 1;

export default function RegisterPage() {
  const navigate = useNavigate();
  const formRef = useRef<HTMLFormElement>(null);
  const options = useQuery({
    queryKey: ["auth", "registration-options"],
    queryFn: authApi.registrationOptions,
    staleTime: 0,
  });
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    lastName: "",
    firstName: "",
    middleName: "",
    username: "",
    groupId: "",
    password: "",
    repeat: "",
  });
  const [consent, setConsent] = useState([false, false, false]);
  const [acceptedVersion, setAcceptedVersion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [recovery, setRecovery] = useState("");
  const update = (name: keyof typeof form, value: string) =>
    setForm((old) => ({ ...old, [name]: value }));
  const version = options.data?.policyVersion ?? "";
  const agreed = acceptedVersion === version && consent.every(Boolean);
  const docsBlocked = !policiesReady && !import.meta.env.DEV;

  /** Проверяет только поля текущего шага: остальные не отрисованы. */
  function goNext() {
    if (!formRef.current?.reportValidity()) return;
    if (step === 0 && (!form.firstName.trim() || !form.lastName.trim())) {
      setError("Введите имя и фамилию.");
      return;
    }
    if (step === 1 && form.password !== form.repeat) {
      setError("Пароли не совпадают.");
      return;
    }
    setError("");
    setStep((s) => Math.min(s + 1, LAST_STEP));
  }

  function goBack() {
    setError("");
    setStep((s) => Math.max(s - 1, 0));
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    // Enter на первых шагах ведёт к следующему шагу, а не к отправке.
    if (step < LAST_STEP) {
      goNext();
      return;
    }
    if (!options.data || !agreed || docsBlocked) return;
    if (form.password !== form.repeat) {
      setStep(1);
      setError("Пароли не совпадают.");
      return;
    }
    if (!form.firstName.trim() || !form.lastName.trim()) {
      setStep(0);
      setError("Введите имя и фамилию.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const data = await authApi.register({
        username: form.username.trim().toLowerCase(),
        password: form.password,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        ...(form.middleName.trim()
          ? { middleName: form.middleName.trim() }
          : {}),
        groupId: form.groupId,
        acceptPersonalData: true,
        acceptPrivacyPolicy: true,
        acceptTerms: true,
        policyVersion: version,
      });
      setRecovery(data.recoveryCode);
      setForm((old) => ({ ...old, password: "", repeat: "" }));
    } catch (cause) {
      const detail = apiError(cause);
      setError(detail.message);
      if (
        detail.code === "POLICY_VERSION_CHANGED" ||
        detail.code === "INVALID_GROUP"
      ) {
        setConsent([false, false, false]);
        setAcceptedVersion("");
        // Неверная группа выбирается на шаге «Аккаунт».
        if (detail.code === "INVALID_GROUP") setStep(1);
        void options.refetch();
      }
    } finally {
      setBusy(false);
    }
  }

  if (recovery)
    return (
      <RecoveryCodes
        codes={[recovery]}
        title="Аккаунт создан"
        description="Это код восстановления пароля. Он показывается только один раз — сохраните его отдельно от пароля."
        onContinue={() => {
          setRecovery("");
          navigate("/login", { replace: true });
        }}
      />
    );

  return (
    <section className="auth-panel register-panel">
      <div className="form-icon">
        <FiUserPlus />
      </div>
      <h1>Создать аккаунт</h1>
      <p className="muted">{steps[step].description}</p>

      <ol className="steps" aria-label="Шаги регистрации">
        {steps.map((s, i) => (
          <li
            key={s.label}
            className={`step${i === step ? " is-active" : ""}${i < step ? " is-done" : ""}`}
            aria-current={i === step ? "step" : undefined}
          >
            {i + 1}. {s.label}
          </li>
        ))}
      </ol>

      <form className="auth-form" onSubmit={submit} ref={formRef}>
        {step === 0 && (
          <>
            <div className="form-grid">
              <Field
                label="Фамилия"
                value={form.lastName}
                onChange={(e) => update("lastName", e.target.value)}
                required
                maxLength={100}
                autoComplete="family-name"
              />
              <Field
                label="Имя"
                value={form.firstName}
                onChange={(e) => update("firstName", e.target.value)}
                required
                maxLength={100}
                autoComplete="given-name"
              />
            </div>
            <Field
              label="Отчество (необязательно)"
              value={form.middleName}
              onChange={(e) => update("middleName", e.target.value)}
              maxLength={100}
              autoComplete="additional-name"
            />
          </>
        )}

        {step === 1 && (
          <>
            <Field
              label="Имя пользователя"
              hint="От 3 символов: латиница, цифры, точка, дефис, подчёркивание."
              value={form.username}
              onChange={(e) => update("username", e.target.value)}
              required
              minLength={3}
              maxLength={80}
              pattern={"[A-Za-z0-9._\\-]+"}
              autoComplete="username"
            />
            <div className="field">
              <label htmlFor="group">Учебная группа</label>
              <select
                id="group"
                required
                value={form.groupId}
                onChange={(e) => update("groupId", e.target.value)}
                disabled={options.isPending || options.isError || busy}
              >
                <option value="">
                  {options.isPending
                    ? "Загружаем группы…"
                    : "Выберите свою группу"}
                </option>
                {options.data?.groups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.code} — {group.specialty.name}
                  </option>
                ))}
              </select>
              {options.isError && (
                <button
                  type="button"
                  className="text-link"
                  onClick={() => void options.refetch()}
                >
                  Не удалось загрузить. Повторить
                </button>
              )}
              {options.data?.groups.length === 0 && (
                <small>
                  Пока нет доступных групп. Обратитесь к администратору.
                </small>
              )}
            </div>
            <Field
              label="Пароль"
              type="password"
              hint="Не менее 12 символов."
              value={form.password}
              onChange={(e) => update("password", e.target.value)}
              required
              minLength={12}
              maxLength={128}
              autoComplete="new-password"
            />
            <Field
              label="Повторите пароль"
              type="password"
              value={form.repeat}
              onChange={(e) => update("repeat", e.target.value)}
              required
              minLength={12}
              maxLength={128}
              autoComplete="new-password"
            />
          </>
        )}

        {step === LAST_STEP && (
          <>
            {!policiesReady && (
              <div className="notice">
                {import.meta.env.DEV
                  ? "Тестовый режим: документы пока не подключены. Используйте только вымышленные данные."
                  : "Регистрация недоступна до публикации документов платформы."}
              </div>
            )}
            <div className="consents">
              <small>Версия документов: {version || "—"}</small>
              {policies.map((policy, i) => (
                <label className="check" key={policy.label}>
                  <input
                    type="checkbox"
                    disabled={!version || busy || docsBlocked}
                    checked={acceptedVersion === version && Boolean(consent[i])}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setConsent((old) =>
                        (acceptedVersion === version
                          ? old
                          : [false, false, false]
                        ).map((value, j) => (i === j ? checked : value)),
                      );
                      setAcceptedVersion(version);
                    }}
                  />
                  <span>
                    Принимаю:{" "}
                    {policy.url ? (
                      <a
                        href={policy.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {policy.label}
                      </a>
                    ) : (
                      policy.label
                    )}
                  </span>
                </label>
              ))}
            </div>
          </>
        )}

        <FormError message={error} />

        <div className={`form-actions${step > 0 ? " has-back" : ""}`}>
          {step > 0 && (
            <button
              type="button"
              className="secondary"
              disabled={busy}
              onClick={goBack}
            >
              <FiArrowLeft /> Назад
            </button>
          )}
          {step < LAST_STEP ? (
            <button className="primary" type="submit">
              Далее
              <FiArrowRight />
            </button>
          ) : (
            <button
              className="primary"
              type="submit"
              disabled={
                busy ||
                !agreed ||
                !form.groupId ||
                !options.data ||
                docsBlocked
              }
            >
              {busy ? "Создаём аккаунт…" : "Зарегистрироваться"}
              <FiArrowRight />
            </button>
          )}
        </div>
      </form>

      <p className="auth-bottom">
        Уже есть аккаунт? <Link to="/login">Войти</Link>
      </p>
    </section>
  );
}
