import SmartTable from "../../../shared/ui/table/SmartTable";
import { useState } from "react";
import { Link } from "react-router";
import { FiEye } from "react-icons/fi";
import { useAuth } from "../../auth/context/auth.context";
import {
  CatalogDialog,
  ConfirmStatus,
} from "../../../shared/ui/catalog/CatalogDialog";
import { CatalogError } from "../../../shared/ui/catalog/CatalogControls";
import {
  PeopleHeading,
  PeopleSummary,
  PeopleToolbar,
  PeopleResults,
  PersonCell,
  PersonStatus,
  StatusFilter,
  BooleanFilter,
} from "../../../shared/ui/people/PeopleControls";
import { personName } from "../../../shared/ui/people/people.types";
import {
  useGroupOptions,
  useSpecialtyOptions,
} from "../../../shared/ui/people/usePeople";
import { usePersonAction } from "../../../shared/ui/people/usePersonAction";
import { apiError } from "../../../shared/api/http";
import { studentsApi } from "../api/students.api";
import { useStudents, useStudent } from "../hooks/useStudents";
import StudentDetails, { MembershipBadge } from "../components/StudentDetails";
import TransferForm from "../components/TransferForm";
import type { Student } from "../types/students.types";
const sorts: [string, string][] = [
  ["lastName", "По фамилии"],
  ["firstName", "По имени"],
  ["username", "По логину"],
  ["createdAt", "По регистрации"],
  ["updatedAt", "По изменению"],
  ["membershipVerifiedAt", "По подтверждению"],
];
function Details({
  actor,
  id,
  close,
}: {
  actor: string;
  id: string;
  close: () => void;
}) {
  const q = useStudent(actor, id);
  return (
    <CatalogDialog title="Профиль студента" busy={false} close={close}>
      <div className="cat-form">
        {q.isPending && <p>Загрузка…</p>}
        {q.isError && (
          <CatalogError
            message={apiError(q.error).message}
            retry={() => void q.refetch()}
          />
        )}
        {q.data && <StudentDetails student={q.data} />}
      </div>
    </CatalogDialog>
  );
}
export default function StudentsPage() {
  const { user } = useAuth();
  const actor = user?.id ?? "";
  const { params, change, query } = useStudents(actor);
  const groups = useGroupOptions(actor);
  const specialties = useSpecialtyOptions(actor);
  const action = usePersonAction();
  const [dialog, setDialog] = useState<{
    type: "detail" | "transfer" | "verify";
    item: Student;
  } | null>(null);
  function open(type: "detail" | "transfer" | "verify", item: Student) {
    action.reset();
    setDialog({ type, item });
  }
  function close() {
    if (!action.busy) setDialog(null);
  }
  if (user?.role !== "ADMIN") return null;
  return (
    <section className="nl-page cat-page">
      <PeopleHeading
        title="Студенты"
        subtitle="Учебные профили, принадлежность к группам и подтверждение."
      >
        <Link className="cat-secondary" to="/groups">
          Учебные группы →
        </Link>
      </PeopleHeading>
      <PeopleSummary
        label="Студентов по текущим фильтрам"
        total={query.data?.pagination.total}
      />
      {action.notice && (
        <p className="cat-notice" role="status">
          {action.notice}
        </p>
      )}
      <section className="nl-panel cat-panel">
        <PeopleToolbar
          params={params}
          change={change}
          sorts={sorts}
          busy={query.isFetching}
          refresh={() => void query.refetch()}
        >
          <StatusFilter
            value={params.status}
            change={(status) => change({ status })}
          />
          <BooleanFilter
            label="Подтверждение"
            value={params.verified}
            change={(verified) => change({ verified })}
            yes="Подтверждён"
            no="Не подтверждён"
          />
          <select
            aria-label="Специальность"
            value={params.specialtyId ?? ""}
            disabled={!specialties.data}
            onChange={(e) =>
              change({
                specialtyId: e.target.value || undefined,
                groupId: undefined,
              })
            }
          >
            <option value="">Все специальности</option>
            {specialties.data?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Группа"
            disabled={!groups.data}
            value={params.groupId ?? ""}
            onChange={(e) => change({ groupId: e.target.value || undefined })}
          >
            <option value="">Все группы</option>
            {groups.data
              ?.filter(
                (g) =>
                  !params.specialtyId || g.specialtyId === params.specialtyId,
              )
              .map((g) => (
                <option key={g.id} value={g.id}>
                  {g.code}
                </option>
              ))}
          </select>
        </PeopleToolbar>
        {groups.isError && (
          <CatalogError
            message="Не удалось загрузить группы"
            retry={() => void groups.refetch()}
          />
        )}
        {specialties.isError && (
          <CatalogError
            message="Не удалось загрузить специальности"
            retry={() => void specialties.refetch()}
          />
        )}
        <PeopleResults query={query} change={change}>
          {(items) => (
            <SmartTable
              data={items}
              dataKey="userId"
              mode="sort"
              serverSort
              removableSort={false}
              sortState={{
                field: params.sortBy ?? null,
                order: params.sortOrder ?? null,
              }}
              onSort={(s) => {
                if (s.field && s.order)
                  change({ sortBy: s.field, sortOrder: s.order });
              }}
              scrollHeight="min(62dvh, 660px)"
              columns={[
                {
                  key: "col0",
                  sortField: "lastName",
                  header: "Студент",
                  render: (s) => (
                    <>
                      <PersonCell person={s.user} secondary={s.user.username} />
                    </>
                  ),
                },
                {
                  key: "col1",
                  header: "Группа",
                  render: (s) => (
                    <>
                      <strong>{s.group.code}</strong>
                      <p className="cat-row-description">
                        {s.group.specialty.name}
                      </p>
                    </>
                  ),
                },
                {
                  key: "col2",
                  header: "Статус",
                  render: (s) => (
                    <>
                      <PersonStatus status={s.user.status} />
                    </>
                  ),
                },
                {
                  key: "col3",
                  sortField: "membershipVerifiedAt",
                  header: "Подтверждение",
                  render: (s) => (
                    <>
                      <MembershipBadge verified={s.membershipVerified} />
                    </>
                  ),
                },
                {
                  key: "col4",
                  header: "Действия",
                  align: "right",
                  render: (s) => (
                    <>
                      <div className="people-actions">
                        <button
                          className="cat-icon"
                          aria-label={`Подробнее: ${personName(s.user)}`}
                          onClick={() => open("detail", s)}
                        >
                          <FiEye />
                        </button>
                        <button
                          className="cat-secondary"
                          disabled={
                            !groups.data || s.user.status === "ARCHIVED"
                          }
                          onClick={() => open("transfer", s)}
                        >
                          Перевести
                        </button>
                        <button
                          className="cat-secondary"
                          disabled={
                            !s.membershipVerified &&
                            (s.user.status !== "ACTIVE" ||
                              !s.group.isActive ||
                              !s.group.specialty.isActive ||
                              Boolean(s.group.archivedAt))
                          }
                          onClick={() => open("verify", s)}
                        >
                          {s.membershipVerified
                            ? "Снять подтверждение"
                            : "Подтвердить"}
                        </button>
                      </div>
                    </>
                  ),
                },
              ]}
            />
          )}
        </PeopleResults>
      </section>
      {dialog?.type === "detail" && (
        <Details actor={actor} id={dialog.item.userId} close={close} />
      )}
      {dialog?.type === "transfer" && (
        <TransferForm
          student={dialog.item}
          groups={groups.data ?? []}
          busy={action.busy}
          error={action.error}
          close={close}
          save={(groupId) =>
            void action.run(
              () => studentsApi.transfer(dialog.item.userId, groupId),
              () => setDialog(null),
              "Студент переведён; подтверждение сброшено",
            )
          }
        />
      )}
      {dialog?.type === "verify" && (
        <ConfirmStatus
          title={
            dialog.item.membershipVerified
              ? "Отозвать подтверждение?"
              : "Подтвердить принадлежность?"
          }
          text={`${personName(dialog.item.user)} — ${dialog.item.group.code}. ${dialog.item.membershipVerified ? "Принадлежность будет отмечена как неподтверждённая." : "Подтвердите, что студент действительно числится в этой группе."}`}
          action="Подтвердить"
          danger={dialog.item.membershipVerified}
          busy={action.busy}
          error={action.error}
          close={close}
          confirm={() =>
            void action.run(
              () =>
                studentsApi.verify(
                  dialog.item.userId,
                  !dialog.item.membershipVerified,
                ),
              () => setDialog(null),
              "Подтверждение обновлено",
            )
          }
        />
      )}
    </section>
  );
}
