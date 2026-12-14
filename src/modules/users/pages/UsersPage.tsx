import SmartTable from "../../../shared/ui/table/SmartTable";
import { useState } from "react";
import { FiPlus, FiEye, FiEdit2 } from "react-icons/fi";
import { useAuth } from "../../auth/context/auth.context";
import type { UserRole, UserStatus } from "../../auth/types/auth.types";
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
  SecretDialog,
} from "../../../shared/ui/people/PeopleControls";
import {
  dateLabel,
  roles,
  statusLabels,
  personName,
} from "../../../shared/ui/people/people.types";
import { useGroupOptions } from "../../../shared/ui/people/usePeople";
import { usePersonAction } from "../../../shared/ui/people/usePersonAction";
import { usersApi } from "../api/users.api";
import { useUsers } from "../hooks/useUsers";
import UserForm from "../components/UserForm";
import UserDetails from "../components/UserDetails";
import type { ManagedUser, NewUser } from "../types/users.types";
type Dialog =
  | { type: "form"; item: ManagedUser | null }
  | { type: "details" | "manage" | "revoke" | "reset"; item: ManagedUser }
  | { type: "status"; item: ManagedUser; status: UserStatus }
  | {
      type: "secret";
      username: string;
      secret: string;
      title: string;
      text: string;
    };
const sorts: [string, string][] = [
  ["lastName", "По фамилии"],
  ["firstName", "По имени"],
  ["username", "По логину"],
  ["createdAt", "По регистрации"],
  ["updatedAt", "По изменению"],
  ["lastLoginAt", "По последнему входу"],
];
export default function UsersPage() {
  const { user } = useAuth();
  const actor = user?.id ?? "";
  const { params, change, query } = useUsers(actor);
  const groups = useGroupOptions(actor);
  const action = usePersonAction();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [verified, setVerified] = useState(false);
  function open(value: Dialog) {
    action.reset();
    setVerified(false);
    setDialog(value);
  }
  function close() {
    if (!action.busy) setDialog(null);
  }
  function save(input: NewUser) {
    if (dialog?.type !== "form") return;
    const item = dialog.item;
    if (item) {
      const { firstName, lastName, middleName } = input;
      void action.run(
        () => usersApi.update(item.id, { firstName, lastName, middleName }),
        () => setDialog(null),
        "Пользователь обновлён",
      );
    } else
      void action.run(
        () => usersApi.create(input),
        (result) =>
          setDialog({
            type: "secret",
            username: result.user.username,
            secret: result.initialPassword,
            title: "Психолог создан",
            text: "Временный пароль для первого входа и настройки MFA.",
          }),
        "Психолог создан",
      );
  }
  if (user?.role !== "ADMIN") return null;
  return (
    <section className="nl-page cat-page">
      <PeopleHeading
        title="Пользователи"
        subtitle="Учётные записи, доступ и безопасность."
      >
        <button
          className="cat-primary"
          onClick={() => open({ type: "form", item: null })}
        >
          <FiPlus /> Создать психолога
        </button>
      </PeopleHeading>
      <PeopleSummary
        total={query.data?.pagination.total}
        label="Пользователей по текущим фильтрам"
      />
      {action.notice && (
        <p role="status" className="cat-notice">
          {action.notice}
        </p>
      )}
      <section className="nl-panel cat-panel">
        <PeopleToolbar
          params={params}
          change={change}
          busy={query.isFetching}
          refresh={() => void query.refetch()}
          sorts={sorts}
        >
          <StatusFilter
            value={params.status}
            change={(status) => change({ status })}
          />
          <select
            aria-label="Роль"
            value={params.role ?? ""}
            onChange={(e) =>
              change({
                role: (e.target.value || undefined) as UserRole | undefined,
              })
            }
          >
            <option value="">Все роли</option>
            {Object.entries(roles).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
          <select
            aria-label="Учебная группа"
            disabled={!groups.data}
            value={params.groupId ?? ""}
            onChange={(e) => change({ groupId: e.target.value || undefined })}
          >
            <option value="">Все группы</option>
            {groups.data?.map((g) => (
              <option key={g.id} value={g.id}>
                {g.code}
              </option>
            ))}
          </select>
        </PeopleToolbar>
        {groups.isError && (
          <CatalogError
            message="Не удалось загрузить список групп"
            retry={() => void groups.refetch()}
          />
        )}
        <PeopleResults query={query} change={change}>
          {(items) => (
            <SmartTable
              data={items}
              dataKey="id"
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
                  header: "Пользователь",
                  render: (item) => (
                    <>
                      <PersonCell person={item} secondary={item.username} />
                    </>
                  ),
                },
                {
                  key: "col1",
                  header: "Роль",
                  render: (item) => <>{roles[item.role]}</>,
                },
                {
                  key: "col2",
                  header: "Статус",
                  render: (item) => (
                    <>
                      <PersonStatus status={item.status} />
                    </>
                  ),
                },
                {
                  key: "col3",
                  header: "MFA",
                  render: (item) => (
                    <>{item.mfaEnabled ? "Включена" : "Не настроена"}</>
                  ),
                },
                {
                  key: "col4",
                  sortField: "lastLoginAt",
                  header: "Последний вход",
                  render: (item) => <>{dateLabel(item.lastLoginAt)}</>,
                },
                {
                  key: "col5",
                  header: "Действия",
                  align: "right",
                  render: (item) => (
                    <>
                      <div className="people-actions">
                        <button
                          className="cat-icon"
                          title="Подробнее"
                          aria-label={`Подробнее: ${personName(item)}`}
                          onClick={() => open({ type: "details", item })}
                        >
                          <FiEye />
                        </button>
                        {item.role !== "ADMIN" && (
                          <>
                            <button
                              className="cat-icon"
                              title="Изменить ФИО"
                              aria-label={`Изменить ${personName(item)}`}
                              onClick={() => open({ type: "form", item })}
                            >
                              <FiEdit2 />
                            </button>
                            <button
                              className="cat-secondary"
                              onClick={() => open({ type: "manage", item })}
                            >
                              Управлять
                            </button>
                          </>
                        )}
                      </div>
                    </>
                  ),
                },
              ]}
            />
          )}
        </PeopleResults>
      </section>
      {dialog?.type === "form" && (
        <UserForm
          item={dialog.item}
          busy={action.busy}
          error={action.error}
          close={close}
          save={save}
        />
      )}
      {dialog?.type === "details" && (
        <UserDetails actor={actor} id={dialog.item.id} close={close} />
      )}
      {dialog?.type === "manage" && (
        <CatalogDialog
          title="Управление доступом"
          caption={personName(dialog.item)}
          busy={false}
          close={close}
        >
          <div className="cat-form">
            <PersonStatus status={dialog.item.status} />
            {(["ACTIVE", "BLOCKED", "ARCHIVED"] as const)
              .filter((s) => s !== dialog.item.status)
              .map((status) => (
                <button
                  key={status}
                  className={
                    status === "ACTIVE" ? "cat-secondary" : "cat-danger"
                  }
                  onClick={() =>
                    open({ type: "status", item: dialog.item, status })
                  }
                >
                  {status === "ACTIVE"
                    ? "Восстановить доступ"
                    : status === "BLOCKED"
                      ? "Заблокировать"
                      : "Архивировать"}
                </button>
              ))}
            <button
              className="cat-secondary"
              onClick={() => open({ type: "revoke", item: dialog.item })}
            >
              Завершить все сессии
            </button>
            <button
              className="cat-secondary"
              disabled={
                !dialog.item.mfaEnabled || dialog.item.status !== "ACTIVE"
              }
              onClick={() => open({ type: "reset", item: dialog.item })}
            >
              Выдать код сброса пароля
            </button>
            {(!dialog.item.mfaEnabled || dialog.item.status !== "ACTIVE") && (
              <p className="people-note">
                Сброс доступен только для активного аккаунта с настроенной MFA.
              </p>
            )}
          </div>
        </CatalogDialog>
      )}
      {dialog?.type === "status" && (
        <ConfirmStatus
          title="Изменить статус?"
          text={`${personName(dialog.item)}: ${statusLabels[dialog.status]}. При блокировке или архивации сессии будут завершены.`}
          action="Подтвердить"
          danger={dialog.status !== "ACTIVE"}
          busy={action.busy}
          error={action.error}
          close={close}
          confirm={() =>
            void action.run(
              () => usersApi.status(dialog.item.id, dialog.status),
              () => setDialog(null),
              "Статус обновлён",
            )
          }
        />
      )}
      {dialog?.type === "revoke" && (
        <ConfirmStatus
          title="Завершить все сессии?"
          text={`${personName(dialog.item)} потребуется войти заново.`}
          action="Завершить"
          danger
          busy={action.busy}
          error={action.error}
          close={close}
          confirm={() =>
            void action.run(
              () => usersApi.revoke(dialog.item.id),
              () => setDialog(null),
              "Сессии завершены",
            )
          }
        />
      )}
      {dialog?.type === "reset" && (
        <CatalogDialog
          title="Сброс пароля"
          caption={personName(dialog.item)}
          busy={action.busy}
          close={close}
        >
          <div className="cat-form">
            <p className="cat-info">
              Проверьте личность пользователя перед выдачей. MFA при сбросе не
              отключается.
            </p>
            <label className="people-check">
              <input
                type="checkbox"
                checked={verified}
                disabled={action.busy}
                onChange={(e) => setVerified(e.target.checked)}
              />{" "}
              Я подтвердил личность пользователя
            </label>
            {action.error && <CatalogError message={action.error} />}
            <button
              className="cat-primary"
              disabled={!verified || action.busy}
              onClick={() =>
                void action.run(
                  () => usersApi.passwordReset(dialog.item.id),
                  (r) =>
                    setDialog({
                      type: "secret",
                      username: r.username,
                      secret: r.resetToken,
                      title: "Код сброса пароля",
                      text: `Действителен до ${dateLabel(r.expiresAt)}.`,
                    }),
                  "Код выдан",
                )
              }
            >
              Выдать код
            </button>
          </div>
        </CatalogDialog>
      )}
      {dialog?.type === "secret" && (
        <SecretDialog
          title={dialog.title}
          username={dialog.username}
          secret={dialog.secret}
          text={dialog.text}
          close={close}
        />
      )}
    </section>
  );
}
