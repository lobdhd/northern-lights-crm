import { useState, type FormEvent } from "react";
import { CatalogError } from "../../../shared/ui/catalog/CatalogControls";
import { CatalogDialog } from "../../../shared/ui/catalog/CatalogDialog";
import {
  FormFooter,
  PersonCell,
  PersonStatus,
} from "../../../shared/ui/people/PeopleControls";
import type {
  Availability,
  ProfileInput,
  Psychologist,
} from "../types/psychologists.types";
import { personName } from "../../../shared/ui/people/people.types";
export function ProfileForm({
  item,
  own = false,
  busy,
  error,
  close,
  save,
}: {
  item: Psychologist;
  own?: boolean;
  busy: boolean;
  error: string;
  close: () => void;
  save: (input: ProfileInput) => void;
}) {
  const [jobTitle, setTitle] = useState(item.jobTitle ?? "");
  const [office, setOffice] = useState(item.office ?? "");
  const [bio, setBio] = useState(item.bio ?? "");
  function submit(e: FormEvent) {
    e.preventDefault();
    save({
      jobTitle: jobTitle.trim() || null,
      office: office.trim() || null,
      bio: bio.trim() || null,
    });
  }
  return (
    <CatalogDialog
      title={own ? "Редактировать описание" : "Редактировать профиль"}
      caption={personName(item.user)}
      busy={busy}
      close={close}
    >
      <form className="cat-form" onSubmit={submit}>
        {!own && (
          <>
            <label>
              Должность
              <input
                maxLength={150}
                value={jobTitle}
                disabled={busy}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
            <label>
              Кабинет
              <input
                value={office}
                maxLength={100}
                disabled={busy}
                onChange={(e) => setOffice(e.target.value)}
              />
            </label>
          </>
        )}
        <label>
          О себе
          <textarea
            rows={6}
            value={bio}
            maxLength={4000}
            disabled={busy}
            onChange={(e) => setBio(e.target.value)}
          />
          <small>{bio.length} / 4000</small>
        </label>
        {error && <CatalogError message={error} />}
        <FormFooter busy={busy} close={close} />
      </form>
    </CatalogDialog>
  );
}
export function AvailabilityForm({
  item,
  busy,
  error,
  close,
  save,
}: {
  item: Psychologist;
  busy: boolean;
  error: string;
  close: () => void;
  save: (input: Availability) => void;
}) {
  const [isAcceptingTickets, setTickets] = useState(item.isAcceptingTickets);
  const [isAcceptingAppointments, setAppointments] = useState(
    item.isAcceptingAppointments,
  );
  const allowed = item.user.status === "ACTIVE" && item.user.mfaEnabled;
  function submit(e: FormEvent) {
    e.preventDefault();
    if ((!isAcceptingTickets && !isAcceptingAppointments) || allowed)
      save({ isAcceptingTickets, isAcceptingAppointments });
  }
  return (
    <CatalogDialog
      title="Доступность специалиста"
      caption={personName(item.user)}
      busy={busy}
      close={close}
    >
      <form className="cat-form" onSubmit={submit}>
        <label className="people-check">
          <input
            type="checkbox"
            disabled={busy || (!allowed && !isAcceptingTickets)}
            checked={isAcceptingTickets}
            onChange={(e) => setTickets(e.target.checked)}
          />{" "}
          Принимать обращения из общей очереди
        </label>
        <label className="people-check">
          <input
            type="checkbox"
            disabled={busy || (!allowed && !isAcceptingAppointments)}
            checked={isAcceptingAppointments}
            onChange={(e) => setAppointments(e.target.checked)}
          />{" "}
          Принимать записи на консультации
        </label>
        {!allowed && (
          <p className="cat-info">
            Для включения доступности нужен активный аккаунт и настроенный
            Google Authenticator.
          </p>
        )}
        {error && <CatalogError message={error} />}
        <FormFooter busy={busy} close={close} />
      </form>
    </CatalogDialog>
  );
}
export function AvailabilityBadge({ value }: { value: boolean }) {
  return (
    <span className={`cat-badge ${value ? "cat-badge-active" : ""}`}>
      <i />
      {value ? "Принимает" : "Не принимает"}
    </span>
  );
}
export function PsychologistDetails({ item: p }: { item: Psychologist }) {
  return (
    <div className="people-detail">
      <PersonCell person={p.user} secondary={p.user.username} />
      <dl>
        <div>
          <dt>Статус</dt>
          <dd>
            <PersonStatus status={p.user.status} />
          </dd>
        </div>
        <div>
          <dt>MFA</dt>
          <dd>{p.user.mfaEnabled ? "Настроена" : "Не настроена"}</dd>
        </div>
        <div>
          <dt>Должность</dt>
          <dd>{p.jobTitle || "—"}</dd>
        </div>
        <div>
          <dt>Кабинет</dt>
          <dd>{p.office || "—"}</dd>
        </div>
        <div>
          <dt>Обращения</dt>
          <dd>
            <AvailabilityBadge value={p.isAcceptingTickets} />
          </dd>
        </div>
        <div>
          <dt>Консультации</dt>
          <dd>
            <AvailabilityBadge value={p.isAcceptingAppointments} />
          </dd>
        </div>
      </dl>
      <p
        className="people-note"
        style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
      >
        {p.bio || "Описание не заполнено"}
      </p>
    </div>
  );
}
