import { useState, type FormEvent } from "react";
import { CatalogDialog } from "../../../shared/ui/catalog/CatalogDialog";
import { CatalogError } from "../../../shared/ui/catalog/CatalogControls";
import type { Specialty, SpecialtyInput } from "../types/specialties.types";
export default function SpecialtyForm({
  item,
  save,
  close,
  busy,
  error,
}: {
  item: Specialty | null;
  save: (input: SpecialtyInput) => void;
  close: () => void;
  busy: boolean;
  error: string;
}) {
  const [code, setCode] = useState(item?.code ?? "");
  const [name, setName] = useState(item?.name ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [validation, setValidation] = useState("");
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(code.trim())) {
      setValidation("Код должен содержать латинские буквы, цифры или . _ / -");
      return;
    }
    if (name.trim().length < 2) {
      setValidation("Введите название (минимум 2 символа)");
      return;
    }
    setValidation("");
    save({
      code: code.trim().toUpperCase(),
      name: name.trim(),
      description: description.trim() || null,
    });
  }
  return (
    <CatalogDialog
      title={item ? "Редактирование специальности" : "Новая специальность"}
      caption="Справочник направлений обучения"
      busy={busy}
      close={close}
    >
      <form className="cat-form" onSubmit={submit}>
        <label>
          Код специальности{" "}
          <input
            autoFocus
            required
            maxLength={50}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            disabled={busy}
            placeholder="06130100"
          />
        </label>
        <label>
          Название{" "}
          <input
            required
            minLength={2}
            maxLength={200}
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={busy}
            placeholder="Программное обеспечение"
          />
        </label>
        <label>
          Описание{" "}
          <textarea
            rows={4}
            maxLength={5000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={busy}
            placeholder="Дополнительная информация (необязательно)"
          />
        </label>
        {(validation || error) && (
          <CatalogError message={validation || error} />
        )}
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
            {busy ? "Сохранение…" : item ? "Сохранить" : "Создать"}
          </button>
        </footer>
      </form>
    </CatalogDialog>
  );
}
