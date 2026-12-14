import { useEffect, useId, useRef, type ReactNode } from "react";
import { FiX } from "react-icons/fi";
import { CatalogError } from "./CatalogControls";

type CatalogDialogProps = {
  title: string;
  caption?: string;
  busy: boolean;
  close: () => void;
  children: ReactNode;
};

export function CatalogDialog({ title, caption, busy, close, children }: CatalogDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className="cat-dialog"
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) close();
      }}
    >
      <header className="cat-dialog-header">
        <div>
          <h2 id={id}>{title}</h2>
          {caption && <p>{caption}</p>}
        </div>
        <button
          className="cat-icon"
          type="button"
          aria-label="Закрыть"
          disabled={busy}
          onClick={close}
        >
          <FiX />
        </button>
      </header>
      {children}
    </dialog>
  );
}

type ConfirmStatusProps = {
  title: string;
  text: string;
  action: string;
  busy: boolean;
  error: string;
  close: () => void;
  confirm: () => void;
  danger: boolean;
};

export function ConfirmStatus({
  title,
  text,
  action,
  busy,
  error,
  close,
  confirm,
  danger,
}: ConfirmStatusProps) {
  return (
    <CatalogDialog title={title} busy={busy} close={close}>
      <div className="cat-form">
        <p className="cat-description">{text}</p>
        {error && <CatalogError message={error} />}
        <footer className="cat-dialog-footer">
          <button className="cat-secondary" disabled={busy} onClick={close}>
            Отмена
          </button>
          <button
            className={danger ? "cat-danger" : "cat-primary"}
            disabled={busy}
            onClick={confirm}
          >
            {busy ? "Сохранение…" : action}
          </button>
        </footer>
      </div>
    </CatalogDialog>
  );
}
