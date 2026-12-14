import { useState, type FormEvent } from "react";
import { CatalogDialog } from "../../../shared/ui/catalog/CatalogDialog";
import { CatalogError } from "../../../shared/ui/catalog/CatalogControls";
import {
  priorityLabels,
  type Category,
  type CategoryInput,
  type Priority,
} from "../types/categories.types";
export default function CategoryForm({
  item,
  busy,
  error,
  close,
  save,
}: {
  item: Category | null;
  busy: boolean;
  error: string;
  close: () => void;
  save: (v: CategoryInput) => void;
}) {
  const [code, setCode] = useState(item?.code ?? "");
  const [name, setName] = useState(item?.name ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [priority, setPriority] = useState<Priority>(
    item?.defaultPriority ?? "NORMAL",
  );
  const [order, setOrder] = useState(String(item?.sortOrder ?? 0));
  function submit(e: FormEvent) {
    e.preventDefault();
    if (
      !busy &&
      name.trim().length >= 2 &&
      /^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(code.trim()) &&
      order !== "" &&
      Number.isInteger(Number(order)) &&
      Number(order) >= 0 &&
      Number(order) <= 2147483647
    )
      save({
        code: code.trim().toUpperCase(),
        name: name.trim(),
        description: description.trim() || null,
        defaultPriority: priority,
        sortOrder: Number(order),
      });
  }
  return (
    <CatalogDialog
      title={item ? "Редактировать категорию" : "Новая категория"}
      busy={busy}
      close={close}
    >
      <form className="cat-form" onSubmit={submit}>
        <label>
          Название
          <input
            required
            minLength={2}
            maxLength={150}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label>
          Код
          <input
            required
            pattern="[A-Za-z0-9][A-Za-z0-9_\-]*"
            maxLength={80}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
          />
        </label>
        <label>
          Описание
          <textarea
            rows={3}
            maxLength={5000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        <div className="cat-form-grid">
          <label>
            Приоритет по умолчанию
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
            >
              {Object.entries(priorityLabels).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            Порядок
            <input
              type="number"
              required
              min={0}
              max={2147483647}
              step={1}
              value={order}
              onChange={(e) => setOrder(e.target.value)}
            />
          </label>
        </div>
        {error && <CatalogError message={error} />}
        <footer className="cat-dialog-footer">
          <button
            type="button"
            className="cat-secondary"
            disabled={busy}
            onClick={close}
          >
            Отмена
          </button>
          <button className="cat-primary" disabled={busy}>
            {busy ? "Сохранение…" : "Сохранить"}
          </button>
        </footer>
      </form>
    </CatalogDialog>
  );
}
