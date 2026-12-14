import { useState, type FormEvent } from "react";
import { CatalogDialog } from "../../../shared/ui/catalog/CatalogDialog";
import { CatalogError } from "../../../shared/ui/catalog/CatalogControls";
import type { Specialty } from "../../specialties/types/specialties.types";
import type { StudentGroup, GroupInput } from "../types/groups.types";
export default function GroupForm({
  item,
  options,
  save,
  close,
  busy,
  error,
}: {
  item: StudentGroup | null;
  options: Specialty[];
  save: (input: GroupInput) => void;
  close: () => void;
  busy: boolean;
  error: string;
}) {
  const [code, setCode] = useState(item?.code ?? "");
  const [specialtyId, setSpecialtyId] = useState(item?.specialtyId ?? "");
  const [admissionYear, setAdmissionYear] = useState(
    item?.admissionYear?.toString() ?? "",
  );
  const [graduationYear, setGraduationYear] = useState(
    item?.graduationYear?.toString() ?? "",
  );
  const [validation, setValidation] = useState("");
  const fixedSpecialty = Boolean(item && item.studentCount > 0);
  const choices = options.filter(
    (option) => option.isActive || option.id === item?.specialtyId,
  );
  function submit(e: FormEvent) {
    e.preventDefault();
    if (
      !/^[\p{L}\p{N}][\p{L}\p{N} ._/-]*$/u.test(code.trim()) ||
      code.trim().toUpperCase().length > 50
    ) {
      setValidation("Проверьте код группы");
      return;
    }
    if (
      !specialtyId ||
      (specialtyId !== item?.specialtyId &&
        !choices.some((s) => s.id === specialtyId && s.isActive))
    ) {
      setValidation("Выберите активную специальность");
      return;
    }
    const start = admissionYear === "" ? null : Number(admissionYear);
    const end = graduationYear === "" ? null : Number(graduationYear);
    if (
      [start, end].some(
        (v) => v !== null && (!Number.isInteger(v) || v < 1900 || v > 2100),
      )
    ) {
      setValidation("Допустимые годы: 1900–2100");
      return;
    }
    if (start !== null && end !== null && end < start) {
      setValidation("Год выпуска не может быть раньше года поступления");
      return;
    }
    setValidation("");
    save({
      code: code.trim().toUpperCase(),
      specialtyId,
      admissionYear: start,
      graduationYear: end,
    });
  }
  return (
    <CatalogDialog
      title={item ? "Редактирование группы" : "Новая учебная группа"}
      caption="Учебная группа и её специальность"
      busy={busy}
      close={close}
    >
      <form className="cat-form" onSubmit={submit}>
        <label>
          Код группы{" "}
          <input
            autoFocus
            required
            maxLength={50}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            disabled={busy}
            placeholder="ПО-26-1"
          />
        </label>
        <label>
          Специальность{" "}
          <select
            required
            value={specialtyId}
            onChange={(e) => setSpecialtyId(e.target.value)}
            disabled={busy || fixedSpecialty}
          >
            <option value="">Выберите специальность</option>
            {choices.map((option) => (
              <option key={option.id} value={option.id}>
                {option.code} — {option.name}
                {option.isActive ? "" : " (неактивна)"}
              </option>
            ))}
            {item && !choices.some((s) => s.id === item.specialtyId) && (
              <option value={item.specialtyId}>{item.specialty.name}</option>
            )}
          </select>
          {fixedSpecialty && (
            <small>
              В группе есть студенты. Изменить специальность нельзя.
            </small>
          )}
        </label>
        <div className="cat-form-grid">
          <label>
            Год поступления{" "}
            <input
              type="number"
              min={1900}
              max={2100}
              step={1}
              value={admissionYear}
              onChange={(e) => setAdmissionYear(e.target.value)}
              disabled={busy}
              placeholder="2026"
            />
          </label>
          <label>
            Год выпуска{" "}
            <input
              type="number"
              min={1900}
              max={2100}
              step={1}
              value={graduationYear}
              onChange={(e) => setGraduationYear(e.target.value)}
              disabled={busy}
              placeholder="2030"
            />
          </label>
        </div>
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
          <button
            className="cat-primary"
            disabled={busy || (!item && !choices.some((s) => s.isActive))}
          >
            {busy ? "Сохранение…" : item ? "Сохранить" : "Создать"}
          </button>
        </footer>
      </form>
    </CatalogDialog>
  );
}
