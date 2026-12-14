import { useState, type FormEvent } from "react";
import { CatalogDialog } from "../../../shared/ui/catalog/CatalogDialog";
import { CatalogError } from "../../../shared/ui/catalog/CatalogControls";
import type { CategoryOption } from "../../categories/types/categories.types";
import {
  typeLabels,
  type TicketInput,
  type TicketType,
} from "../types/tickets.types";
export default function TicketForm({
  categories,
  busy,
  error,
  close,
  save,
}: {
  categories: CategoryOption[];
  busy: boolean;
  error: string;
  close: () => void;
  save: (input: TicketInput) => void;
}) {
  const [categoryId, setCategory] = useState("");
  const [type, setType] = useState<TicketType>("SUPPORT_REQUEST");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [urgentRequested, setUrgent] = useState(false);
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!busy && categoryId && subject.trim() && description.trim())
      save({
        categoryId,
        type,
        subject: subject.trim(),
        description: description.trim(),
        urgentRequested,
      });
  }
  return (
    <CatalogDialog title="Новое обращение" busy={busy} close={close}>
      <form className="cat-form" onSubmit={submit}>
        <p className="cat-info">
          Содержание увидит только назначенный психолог. Это не экстренная
          служба: при непосредственной угрозе жизни звоните 112.
        </p>
        <label>
          Категория
          <select
            required
            value={categoryId}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">Выберите категорию</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Тип
          <select
            value={type}
            onChange={(e) => setType(e.target.value as TicketType)}
          >
            {Object.entries(typeLabels).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          Тема
          <input
            required
            maxLength={255}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
        </label>
        <label>
          Описание
          <textarea
            required
            rows={5}
            maxLength={10000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        <label className="ticket-check">
          <input
            type="checkbox"
            checked={urgentRequested}
            onChange={(e) => setUrgent(e.target.checked)}
          />{" "}
          Прошу рассмотреть срочно
        </label>
        {error && <CatalogError message={error} />}
        <footer className="cat-dialog-footer">
          <button
            type="button"
            className="cat-secondary"
            onClick={close}
            disabled={busy}
          >
            Отмена
          </button>
          <button className="cat-primary" disabled={busy || !categoryId}>
            {busy ? "Отправка…" : "Отправить"}
          </button>
        </footer>
      </form>
    </CatalogDialog>
  );
}
