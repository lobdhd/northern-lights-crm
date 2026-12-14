import { useState } from "react";
import { FiCheck, FiCopy, FiKey } from "react-icons/fi";
export default function RecoveryCodes({
  codes,
  title,
  description,
  onContinue,
}: {
  codes: string[];
  title: string;
  description: string;
  onContinue: () => void;
}) {
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(codes.join("\n"));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }
  return (
    <section className="auth-form">
      <div className="form-icon">
        <FiKey />
      </div>
      <h1>{title}</h1>
      <p className="muted">{description}</p>
      <div className="recovery-list">
        {codes.map((code) => (
          <code key={code}>{code}</code>
        ))}
      </div>
      <button type="button" className="secondary" onClick={() => void copy()}>
        {copied ? <FiCheck /> : <FiCopy />}
        {copied ? "Скопировано" : "Копировать коды"}
      </button>
      <label className="check">
        <input
          type="checkbox"
          checked={saved}
          onChange={(e) => setSaved(e.target.checked)}
        />
        Я сохранил(а) коды в безопасном месте.
      </label>
      <button
        type="button"
        className="primary"
        disabled={!saved}
        onClick={onContinue}
      >
        Продолжить ко входу
      </button>
    </section>
  );
}
