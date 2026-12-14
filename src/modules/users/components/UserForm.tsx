import { useState, type FormEvent } from "react";
import { CatalogDialog } from "../../../shared/ui/catalog/CatalogDialog";
import { CatalogError } from "../../../shared/ui/catalog/CatalogControls";
import { FormFooter } from "../../../shared/ui/people/PeopleControls";
import type { ManagedUser, NewUser } from "../types/users.types";
export default function UserForm({
  item,
  busy,
  error,
  close,
  save,
}: {
  item: ManagedUser | null;
  busy: boolean;
  error: string;
  close: () => void;
  save: (input: NewUser) => void;
}) {
  const [firstName, setFirst] = useState(item?.firstName ?? "");
  const [lastName, setLast] = useState(item?.lastName ?? "");
  const [middleName, setMiddle] = useState(item?.middleName ?? "");
  const [username, setUsername] = useState(item?.username ?? "");
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) return;
    save({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      middleName: middleName.trim() || null,
      username: username.trim().toLowerCase(),
    });
  }
  return (
    <CatalogDialog
      title={item ? "Редактировать пользователя" : "Создать психолога"}
      caption={
        item ? "Изменение ФИО" : "Сервер создаст аккаунт и временный пароль"
      }
      busy={busy}
      close={close}
    >
      <form className="cat-form" onSubmit={submit}>
        <label>
          Логин
          <input
            required
            minLength={3}
            maxLength={80}
            pattern={"[a-zA-Z0-9._\\-]+"}
            value={username}
            disabled={Boolean(item) || busy}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="off"
          />
        </label>
        <div className="cat-form-grid">
          <label>
            Фамилия
            <input
              required
              maxLength={100}
              value={lastName}
              disabled={busy}
              onChange={(e) => setLast(e.target.value)}
            />
          </label>
          <label>
            Имя
            <input
              required
              maxLength={100}
              value={firstName}
              disabled={busy}
              onChange={(e) => setFirst(e.target.value)}
            />
          </label>
        </div>
        <label>
          Отчество (необязательно)
          <input
            maxLength={100}
            value={middleName}
            disabled={busy}
            onChange={(e) => setMiddle(e.target.value)}
          />
        </label>
        {!item && (
          <p className="cat-info">
            Новый аккаунт получает роль психолога. При первом входе потребуется
            настроить Google Authenticator.
          </p>
        )}
        {error && <CatalogError message={error} />}
        <FormFooter
          busy={busy}
          close={close}
          label={item ? "Сохранить" : "Создать"}
        />
      </form>
    </CatalogDialog>
  );
}
