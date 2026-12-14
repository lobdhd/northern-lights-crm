import {
  PersonCell,
  PersonStatus,
} from "../../../shared/ui/people/PeopleControls";
import { dateLabel } from "../../../shared/ui/people/people.types";
import type { Student } from "../types/students.types";
export function MembershipBadge({ verified }: { verified: boolean }) {
  return (
    <span className={`cat-badge ${verified ? "cat-badge-active" : ""}`}>
      <i />
      {verified ? "Подтверждён" : "Не подтверждён"}
    </span>
  );
}
export default function StudentDetails({ student: s }: { student: Student }) {
  return (
    <div className="people-detail">
      <PersonCell person={s.user} secondary={s.user.username} />
      <dl>
        <div>
          <dt>Статус</dt>
          <dd>
            <PersonStatus status={s.user.status} />
          </dd>
        </div>
        <div>
          <dt>Принадлежность к группе</dt>
          <dd>
            <MembershipBadge verified={s.membershipVerified} />
          </dd>
        </div>
        <div>
          <dt>Группа</dt>
          <dd>{s.group.code}</dd>
        </div>
        <div>
          <dt>Специальность</dt>
          <dd>{s.group.specialty.name}</dd>
        </div>
        <div>
          <dt>Поступление / выпуск</dt>
          <dd>
            {s.group.admissionYear ?? "—"} / {s.group.graduationYear ?? "—"}
          </dd>
        </div>
        <div>
          <dt>Дата подтверждения</dt>
          <dd>{dateLabel(s.membershipVerifiedAt)}</dd>
        </div>
      </dl>
      {(!s.group.isActive ||
        !s.group.specialty.isActive ||
        s.group.archivedAt) && (
        <p className="cat-info">
          Учебная группа недоступна для новых регистраций.
        </p>
      )}
    </div>
  );
}
