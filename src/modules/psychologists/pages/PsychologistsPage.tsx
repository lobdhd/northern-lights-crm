import SmartTable from "../../../shared/ui/table/SmartTable";
import { useState } from "react";
import { Link } from "react-router";
import { FiEye, FiEdit2 } from "react-icons/fi";
import { useAuth } from "../../auth/context/auth.context";
import { CatalogDialog } from "../../../shared/ui/catalog/CatalogDialog";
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
import { usePersonAction } from "../../../shared/ui/people/usePersonAction";
import { apiError } from "../../../shared/api/http";
import { psychologistsApi } from "../api/psychologists.api";
import { usePsychologists, usePsychologist } from "../hooks/usePsychologists";
import {
  AvailabilityBadge,
  AvailabilityForm,
  ProfileForm,
  PsychologistDetails,
} from "../components/PsychologistForms";
import type { Psychologist } from "../types/psychologists.types";
const sorts: [string, string][] = [
  ["lastName", "По фамилии"],
  ["firstName", "По имени"],
  ["createdAt", "По созданию"],
  ["updatedAt", "По изменению"],
];
function Detail({
  actor,
  id,
  close,
}: {
  actor: string;
  id: string;
  close: () => void;
}) {
  const q = usePsychologist(actor, id);
  return (
    <CatalogDialog title="Профиль психолога" busy={false} close={close}>
      <div className="cat-form">
        {q.isPending && <p>Загрузка…</p>}
        {q.isError && (
          <CatalogError
            message={apiError(q.error).message}
            retry={() => void q.refetch()}
          />
        )}
        {q.data && <PsychologistDetails item={q.data} />}
      </div>
    </CatalogDialog>
  );
}
export default function PsychologistsPage() {
  const { user } = useAuth();
  const actor = user?.id ?? "";
  const { params, change, query } = usePsychologists(actor);
  const action = usePersonAction();
  const [dialog, setDialog] = useState<{
    type: "detail" | "profile" | "availability";
    item: Psychologist;
  } | null>(null);
  function open(
    type: "detail" | "profile" | "availability",
    item: Psychologist,
  ) {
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
        title="Психологи"
        subtitle="Профили, рабочая доступность и состояние аккаунтов."
      >
        <Link className="cat-secondary" to="/users">
          Управление аккаунтами →
        </Link>
      </PeopleHeading>
      <PeopleSummary
        label="Психологов по текущим фильтрам"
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
            label="Обращения"
            value={params.isAcceptingTickets}
            change={(isAcceptingTickets) => change({ isAcceptingTickets })}
            yes="Принимает обращения"
            no="Не принимает обращения"
          />
          <BooleanFilter
            label="Консультации"
            value={params.isAcceptingAppointments}
            change={(isAcceptingAppointments) =>
              change({ isAcceptingAppointments })
            }
            yes="Принимает консультации"
            no="Не принимает консультации"
          />
        </PeopleToolbar>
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
                  header: "Психолог",
                  render: (p) => (
                    <>
                      <PersonCell person={p.user} secondary={p.user.username} />
                    </>
                  ),
                },
                {
                  key: "col1",
                  header: "Должность / кабинет",
                  render: (p) => (
                    <>
                      <strong>{p.jobTitle ?? "—"}</strong>
                      <p className="cat-row-description">
                        {p.office ?? "Кабинет не указан"}
                      </p>
                    </>
                  ),
                },
                {
                  key: "col2",
                  header: "Статус",
                  render: (p) => (
                    <>
                      <PersonStatus status={p.user.status} />
                    </>
                  ),
                },
                {
                  key: "col3",
                  header: "Обращения",
                  render: (p) => (
                    <>
                      <AvailabilityBadge value={p.isAcceptingTickets} />
                    </>
                  ),
                },
                {
                  key: "col4",
                  header: "Консультации",
                  render: (p) => (
                    <>
                      <AvailabilityBadge value={p.isAcceptingAppointments} />
                    </>
                  ),
                },
                {
                  key: "col5",
                  header: "Действия",
                  align: "right",
                  render: (p) => (
                    <>
                      <div className="people-actions">
                        <button
                          className="cat-icon"
                          aria-label="Подробнее"
                          onClick={() => open("detail", p)}
                        >
                          <FiEye />
                        </button>
                        <button
                          className="cat-icon"
                          aria-label="Редактировать профиль"
                          onClick={() => open("profile", p)}
                        >
                          <FiEdit2 />
                        </button>
                        <button
                          className="cat-secondary"
                          onClick={() => open("availability", p)}
                        >
                          Доступность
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
        <Detail actor={actor} id={dialog.item.userId} close={close} />
      )}
      {dialog?.type === "profile" && (
        <ProfileForm
          item={dialog.item}
          busy={action.busy}
          error={action.error}
          close={close}
          save={(data) =>
            void action.run(
              () => psychologistsApi.update(dialog.item.userId, data),
              () => setDialog(null),
              "Профиль обновлён",
            )
          }
        />
      )}
      {dialog?.type === "availability" && (
        <AvailabilityForm
          item={dialog.item}
          busy={action.busy}
          error={action.error}
          close={close}
          save={(data) =>
            void action.run(
              () => psychologistsApi.availability(dialog.item.userId, data),
              () => setDialog(null),
              "Доступность обновлена",
            )
          }
        />
      )}
    </section>
  );
}
