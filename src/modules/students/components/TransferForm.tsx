import { useState, type FormEvent } from "react";
import { CatalogDialog } from "../../../shared/ui/catalog/CatalogDialog";
import { CatalogError } from "../../../shared/ui/catalog/CatalogControls";
import { FormFooter } from "../../../shared/ui/people/PeopleControls";
import { personName } from "../../../shared/ui/people/people.types";
import type { StudentGroup } from "../../groups/types/groups.types";
import type { Student } from "../types/students.types";
export default function TransferForm({
  student,
  groups,
  busy,
  error,
  close,
  save,
}: {
  student: Student;
  groups: StudentGroup[];
  busy: boolean;
  error: string;
  close: () => void;
  save: (id: string) => void;
}) {
  const [groupId, setGroupId] = useState("");
  const available = groups.filter(
    (g) =>
      g.id !== student.groupId &&
      g.isActive &&
      g.specialty.isActive &&
      !g.archivedAt,
  );
  function submit(e: FormEvent) {
    e.preventDefault();
    if (available.some((g) => g.id === groupId)) save(groupId);
  }
  return (
    <CatalogDialog
      title="Перевести студента"
      caption={personName(student.user)}
      busy={busy}
      close={close}
    >
      <form className="cat-form" onSubmit={submit}>
        <p className="cat-info">
          Текущая группа: {student.group.code}. После перевода подтверждение
          принадлежности к группе будет сброшено.
        </p>
        <label>
          Новая группа
          <select
            required
            value={groupId}
            disabled={busy}
            onChange={(e) => setGroupId(e.target.value)}
          >
            <option value="">Выберите группу</option>
            {available.map((g) => (
              <option key={g.id} value={g.id}>
                {g.code} — {g.specialty.name}
              </option>
            ))}
          </select>
        </label>
        {!available.length && (
          <p className="people-note">Нет других доступных групп.</p>
        )}
        {error && <CatalogError message={error} />}
        <FormFooter busy={busy} close={close} label="Перевести" />
      </form>
    </CatalogDialog>
  );
}
