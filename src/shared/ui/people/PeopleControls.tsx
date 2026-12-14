import { useState, type FormEvent, type ReactNode } from "react";
import { FiSearch, FiRefreshCw, FiUser, FiCopy } from "react-icons/fi";
import { CatalogDialog } from "../catalog/CatalogDialog";
import {
  CatalogEmpty,
  CatalogError,
  CatalogPagination,
} from "../catalog/CatalogControls";
import { apiError } from "../../api/http";
import type { CatalogPage } from "../catalog/catalog.types";
import type { UserStatus } from "../../../modules/auth/types/auth.types";
import {
  personName,
  statusLabels,
  type PersonName,
  type ListParams,
} from "./people.types";
import "../catalog/catalog.css";
import "./people.css";
export function PeopleHeading({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children?: ReactNode;
}) {
  return (
    <div className="nl-page-title">
      <div>
        <p className="nl-kicker">Northern Lights</p>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {children}
    </div>
  );
}
export function PersonCell({
  person,
  secondary,
}: {
  person: PersonName;
  secondary?: string;
}) {
  return (
    <div className="people-person">
      <span className="people-avatar" aria-hidden="true">
        {person.lastName[0]}
        {person.firstName[0]}
      </span>
      <div>
        <strong>{personName(person)}</strong>
        {secondary && <p className="cat-row-description">{secondary}</p>}
      </div>
    </div>
  );
}
export function PersonStatus({ status }: { status: UserStatus }) {
  return (
    <span
      className={`cat-badge ${status === "ACTIVE" ? "cat-badge-active" : status === "BLOCKED" ? "people-badge-blocked" : ""}`}
    >
      <i />
      {statusLabels[status]}
    </span>
  );
}
export function StatusFilter({
  value,
  change,
}: {
  value: UserStatus | undefined;
  change: (value: UserStatus | undefined) => void;
}) {
  return (
    <select
      aria-label="Статус"
      value={value ?? ""}
      onChange={(e) =>
        change((e.target.value || undefined) as UserStatus | undefined)
      }
    >
      <option value="">Все статусы</option>
      {Object.entries(statusLabels).map(([id, label]) => (
        <option value={id} key={id}>
          {label}
        </option>
      ))}
    </select>
  );
}
export function BooleanFilter({
  label,
  value,
  change,
  yes = "Да",
  no = "Нет",
}: {
  label: string;
  value?: "true" | "false" | undefined;
  change: (value: "true" | "false" | undefined) => void;
  yes?: string;
  no?: string;
}) {
  return (
    <select
      aria-label={label}
      value={value ?? ""}
      onChange={(e) =>
        change((e.target.value || undefined) as "true" | "false" | undefined)
      }
    >
      <option value="">{label}: все</option>
      <option value="true">{yes}</option>
      <option value="false">{no}</option>
    </select>
  );
}
export function PeopleToolbar({
  params,
  change,
  refresh,
  busy,
  sorts,
  children,
}: {
  params: ListParams;
  change: (p: Partial<ListParams>) => void;
  refresh: () => void;
  busy: boolean;
  sorts?: readonly [string, string][];
  children?: ReactNode;
}) {
  const [search, setSearch] = useState(params.search);
  function submit(e: FormEvent) {
    e.preventDefault();
    change({ search: search.trim() });
  }
  return (
    <div className="cat-toolbar">
      <form className="cat-search" onSubmit={submit}>
        <FiSearch />
        <input
          aria-label="Поиск по имени"
          placeholder="ФИО или логин"
          value={search}
          maxLength={200}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button className="cat-secondary" type="submit">
          Найти
        </button>
        {search && (
          <button
            type="button"
            className="cat-icon"
            aria-label="Очистить поиск"
            onClick={() => {
              setSearch("");
              change({ search: "" });
            }}
          >
            ×
          </button>
        )}
      </form>
      {children}
      {sorts && (
        <>
          <select
            aria-label="Сортировка"
            value={params.sortBy}
            onChange={(e) => change({ sortBy: e.target.value })}
          >
            {sorts.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <select
            aria-label="Порядок сортировки"
            value={params.sortOrder}
            onChange={(e) =>
              change({ sortOrder: e.target.value === "desc" ? "desc" : "asc" })
            }
          >
            <option value="asc">По возрастанию</option>
            <option value="desc">По убыванию</option>
          </select>
        </>
      )}
      <button
        type="button"
        className="cat-icon cat-refresh"
        aria-label="Обновить"
        onClick={refresh}
        disabled={busy}
      >
        <FiRefreshCw className={busy ? "nl-spin" : undefined} />
      </button>
    </div>
  );
}
export function PeopleResults<T>({
  query,
  change,
  children,
}: {
  query: {
    data?: CatalogPage<T> | undefined;
    isPending: boolean;
    isFetching: boolean;
    isError: boolean;
    error: unknown;
    refetch: () => Promise<unknown>;
  };
  change: (params: Partial<ListParams>) => void;
  children: (items: T[]) => ReactNode;
}) {
  return (
    <>
      {query.isPending && (
        <div className="cat-loading" role="status">
          <span className="spinner" /> Загрузка…
        </div>
      )}
      {query.isError && (
        <CatalogError
          message={apiError(query.error).message}
          retry={() => void query.refetch()}
        />
      )}
      {query.data && (
        <>
          {query.data.items.length ? (
            children(query.data.items)
          ) : (
            <CatalogEmpty text="Записи не найдены">
              <p>Измените параметры поиска или фильтры.</p>
            </CatalogEmpty>
          )}
          <CatalogPagination
            pagination={query.data.pagination}
            busy={query.isFetching}
            onPage={(page) => change({ page })}
            onLimit={(limit) => change({ limit })}
          />
        </>
      )}
    </>
  );
}
export function PeopleSummary({
  total,
  label,
}: {
  total: number | undefined;
  label: string;
}) {
  return (
    <div className="nl-panel cat-summary">
      <span className="nl-feature-icon">
        <FiUser />
      </span>
      <div>
        <strong>{total ?? "—"}</strong>
        <p>{label}</p>
      </div>
    </div>
  );
}
export function FormFooter({
  busy,
  close,
  label = "Сохранить",
}: {
  busy: boolean;
  close: () => void;
  label?: string;
}) {
  return (
    <footer className="cat-dialog-footer">
      <button
        type="button"
        className="cat-secondary"
        disabled={busy}
        onClick={close}
      >
        Отмена
      </button>
      <button className="cat-primary" type="submit" disabled={busy}>
        {busy ? "Сохранение…" : label}
      </button>
    </footer>
  );
}
export function SecretDialog({
  title,
  username,
  secret,
  text,
  close,
}: {
  title: string;
  username: string;
  secret: string;
  text: string;
  close: () => void;
}) {
  const [confirmed, setConfirmed] = useState(false);
  const [copyError, setCopyError] = useState("");
  return (
    <CatalogDialog title={title} busy={!confirmed} close={close}>
      <div className="cat-form">
        <p className="cat-info">
          {text} Значение показывается только сейчас. Передайте его лично по
          защищённому каналу.
        </p>
        <label>
          Логин
          <input readOnly value={username} />
        </label>
        <label>
          Одноразовые данные
          <input
            readOnly
            autoComplete="off"
            value={secret}
            onFocus={(e) => e.currentTarget.select()}
          />
        </label>
        <button
          className="cat-secondary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(secret);
              setCopyError("Скопировано");
            } catch {
              setCopyError("Скопируйте вручную из поля выше");
            }
          }}
        >
          <FiCopy /> Копировать
        </button>
        {copyError && <p role="status">{copyError}</p>}
        <label className="people-check">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
          />{" "}
          Я сохранил данные в безопасном месте
        </label>
        <button className="cat-primary" disabled={!confirmed} onClick={close}>
          Готово
        </button>
      </div>
    </CatalogDialog>
  );
}
