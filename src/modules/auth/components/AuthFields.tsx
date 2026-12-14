import { useId, useState, type ComponentProps } from "react";
import { FiEye, FiEyeOff } from "react-icons/fi";
type Props = ComponentProps<"input"> & { label: string; hint?: string };
export function Field({ label, hint, type = "text", id, ...props }: Props) {
  const generated = useId();
  const fieldId = id ?? generated;
  const [visible, setVisible] = useState(false);
  return (
    <div className="field">
      <label htmlFor={fieldId}>{label}</label>
      <div className="input-wrap">
        <input
          {...props}
          id={fieldId}
          type={type === "password" && visible ? "text" : type}
          aria-describedby={hint ? `${fieldId}-hint` : undefined}
        />
        {type === "password" && (
          <button
            type="button"
            className="eye"
            aria-label={visible ? "Скрыть пароль" : "Показать пароль"}
            onClick={() => setVisible((v) => !v)}
          >
            {visible ? <FiEyeOff /> : <FiEye />}
          </button>
        )}
      </div>
      {hint && <small id={`${fieldId}-hint`}>{hint}</small>}
    </div>
  );
}
export function FormError({ message }: { message: string }) {
  return message ? (
    <div className="form-error" role="alert">
      {message}
    </div>
  ) : null;
}
