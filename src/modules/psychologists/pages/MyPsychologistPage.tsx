import { useState } from "react";
import { useAuth } from "../../auth/context/auth.context";
import { CatalogError } from "../../../shared/ui/catalog/CatalogControls";
import { PeopleHeading } from "../../../shared/ui/people/PeopleControls";
import { usePersonAction } from "../../../shared/ui/people/usePersonAction";
import { apiError } from "../../../shared/api/http";
import { dateLabel } from "../../../shared/ui/people/people.types";
import { psychologistsApi } from "../api/psychologists.api";
import { useMyPsychologist, useMyWorkload } from "../hooks/usePsychologists";
import {
  ProfileForm,
  AvailabilityForm,
  PsychologistDetails,
} from "../components/PsychologistForms";
export default function MyPsychologistPage() {
  const { user } = useAuth();
  const actor = user?.id ?? "";
  const profile = useMyPsychologist(actor);
  const workload = useMyWorkload(actor);
  const action = usePersonAction();
  const [dialog, setDialog] = useState<"profile" | "availability" | null>(null);
  const p = profile.data;
  const w = workload.data;
  function close() {
    if (!action.busy) setDialog(null);
  }
  return (
    <section className="nl-page cat-page">
      <PeopleHeading
        title="Мой рабочий профиль"
        subtitle="Описание, доступность и текущая нагрузка."
      />
      {profile.isPending && <p>Загрузка профиля…</p>}
      {profile.isError && (
        <CatalogError
          message={apiError(profile.error).message}
          retry={() => void profile.refetch()}
        />
      )}
      {action.notice && (
        <p role="status" className="cat-notice">
          {action.notice}
        </p>
      )}
      {p && (
        <div className="nl-panel people-profile">
          <PsychologistDetails item={p} />
          <div className="people-form-actions">
            <button
              className="cat-secondary"
              onClick={() => {
                action.reset();
                setDialog("profile");
              }}
            >
              Изменить описание
            </button>
            <button
              className="cat-primary"
              onClick={() => {
                action.reset();
                setDialog("availability");
              }}
            >
              Изменить доступность
            </button>
          </div>
        </div>
      )}
      <h2>Текущая нагрузка</h2>
      {workload.isPending && <p>Загрузка нагрузки…</p>}
      {workload.isError && (
        <CatalogError
          message={apiError(workload.error).message}
          retry={() => void workload.refetch()}
        />
      )}
      {w && (
        <>
          <div className="people-metrics">
            {[
              ["Активные обращения", w.tickets.active],
              ["В работе", w.tickets.inProgress],
              ["Ожидают ответа", w.tickets.waitingForUser],
              ["Завершённые назначения", w.tickets.completedAssignments],
              ["Возвращённые назначения", w.tickets.releasedAssignments],
              ["Предстоящие консультации", w.appointments.upcoming],
              ["Ожидают подтверждения", w.appointments.pending],
              ["Подтверждены", w.appointments.confirmed],
              ["Завершённые консультации", w.appointments.completed],
            ].map(([label, value]) => (
              <div className="nl-panel" key={label}>
                <strong>{value}</strong>
                <span>{label}</span>
              </div>
            ))}
          </div>
          <p className="people-note">Данные на {dateLabel(w.asOf)}</p>
        </>
      )}
      {p && dialog === "profile" && (
        <ProfileForm
          own
          item={p}
          busy={action.busy}
          error={action.error}
          close={close}
          save={(data) =>
            void action.run(
              () => psychologistsApi.updateMe(data.bio),
              () => setDialog(null),
              "Описание обновлено",
            )
          }
        />
      )}
      {p && dialog === "availability" && (
        <AvailabilityForm
          item={p}
          busy={action.busy}
          error={action.error}
          close={close}
          save={(data) =>
            void action.run(
              () => psychologistsApi.myAvailability(data),
              () => setDialog(null),
              "Доступность обновлена",
            )
          }
        />
      )}
    </section>
  );
}
