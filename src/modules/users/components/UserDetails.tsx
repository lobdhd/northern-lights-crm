import { CatalogDialog } from "../../../shared/ui/catalog/CatalogDialog";
import { CatalogError } from "../../../shared/ui/catalog/CatalogControls";
import {
  PersonCell,
  PersonStatus,
} from "../../../shared/ui/people/PeopleControls";
import { dateLabel, roles } from "../../../shared/ui/people/people.types";
import { apiError } from "../../../shared/api/http";
import { useUser } from "../hooks/useUsers";
export default function UserDetails({
  actor,
  id,
  close,
}: {
  actor: string;
  id: string;
  close: () => void;
}) {
  const q = useUser(actor, id);
  const u = q.data;
  return (
    <CatalogDialog title="Профиль пользователя" busy={false} close={close}>
      <div className="cat-form">
        {q.isPending && <p>Загрузка…</p>}
        {q.isError && (
          <CatalogError
            message={apiError(q.error).message}
            retry={() => void q.refetch()}
          />
        )}
        {u && (
          <div className="people-detail">
            <PersonCell person={u} secondary={u.username} />
            <dl>
              <div>
                <dt>Роль</dt>
                <dd>{roles[u.role]}</dd>
              </div>
              <div>
                <dt>Статус</dt>
                <dd>
                  <PersonStatus status={u.status} />
                </dd>
              </div>
              <div>
                <dt>Двухфакторная защита</dt>
                <dd>{u.mfaEnabled ? "Включена" : "Не настроена"}</dd>
              </div>
              <div>
                <dt>Последний вход</dt>
                <dd>{dateLabel(u.lastLoginAt)}</dd>
              </div>
              <div>
                <dt>Создан</dt>
                <dd>{dateLabel(u.createdAt)}</dd>
              </div>
              <div>
                <dt>Смена пароля</dt>
                <dd>{dateLabel(u.passwordChangedAt)}</dd>
              </div>
              {u.studentProfile && (
                <>
                  <div>
                    <dt>Группа</dt>
                    <dd>{u.studentProfile.group.code}</dd>
                  </div>
                  <div>
                    <dt>Специальность</dt>
                    <dd>{u.studentProfile.group.specialty.name}</dd>
                  </div>
                </>
              )}
              {u.psychologistProfile && (
                <>
                  <div>
                    <dt>Должность</dt>
                    <dd>{u.psychologistProfile.jobTitle ?? "—"}</dd>
                  </div>
                  <div>
                    <dt>Кабинет</dt>
                    <dd>{u.psychologistProfile.office ?? "—"}</dd>
                  </div>
                </>
              )}
            </dl>
            <p className="people-note">UUID: {u.id}</p>
          </div>
        )}
      </div>
    </CatalogDialog>
  );
}
