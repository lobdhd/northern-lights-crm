import { useState, type FormEvent, type ReactNode } from "react";
import {
  FiSearch,
  FiRefreshCw,
  FiChevronLeft,
  FiChevronRight,
  FiEdit2,
  FiArchive,
  FiRotateCcw,
  FiX,
  FiInbox,
} from "react-icons/fi";
import type {
  CatalogStatus,
  CatalogParams,
  CatalogPage,
} from "./catalog.types";
import "./catalog.css";
export function CatalogFilters<S extends string>({
  params,
  change,
  sorts,
  placeholder,
  refreshing,
  refresh,
  children,
}: {
  params: CatalogParams<S>;
  change: (patch: Partial<CatalogParams<S>>) => void;
  sorts: readonly { value: S; title: string }[];
  placeholder: string;
  refreshing: boolean;
  refresh: () => void;
  children?: ReactNode;
}) {
  const [search, setSearch] = useState(params.search);
  function submit(event: FormEvent) {
    event.preventDefault();
    change({ search: search.trim() });
  }
  return (
    <div className="cat-toolbar">
      <form className="cat-search" onSubmit={submit}>
        <FiSearch aria-hidden="true" />
        <input
          aria-label="Поиск"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          maxLength={200}
          placeholder={placeholder}
        />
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
            <FiX />
          </button>
        )}
        <button className="cat-secondary" type="submit">
          Найти
        </button>
      </form>
      <select
        aria-label="Статус"
        value={params.status}
        onChange={(e) => change({ status: e.target.value as CatalogStatus })}
      >
        <option value="all">Все статусы</option>
        <option value="active">Активные</option>
        <option value="inactive">Неактивные</option>
      </select>
      {children}
      <select
        aria-label="Сортировка"
        value={params.sortBy}
        onChange={(e) => change({ sortBy: e.target.value as S })}
      >
        {sorts.map((sort) => (
          <option value={sort.value} key={sort.value}>
            {sort.title}
          </option>
        ))}
      </select>
      <select
        aria-label="Порядок сортировки"
        value={params.sortOrder}
        onChange={(e) =>
          change({ sortOrder: e.target.value === "asc" ? "asc" : "desc" })
        }
      >
        <option value="asc">По возрастанию</option>
        <option value="desc">По убыванию</option>
      </select>
      <button
        className="cat-icon cat-refresh"
        type="button"
        aria-label="Обновить список"
        title="Обновить"
        onClick={refresh}
        disabled={refreshing}
      >
        <FiRefreshCw className={refreshing ? "nl-spin" : undefined} />
      </button>
    </div>
  );
}
export function CatalogPagination({
  pagination,
  onPage,
  onLimit,
  busy,
}: {
  pagination: CatalogPage<unknown>["pagination"];
  onPage: (page: number) => void;
  onLimit: (limit: number) => void;
  busy: boolean;
}) {
  const { page, limit, total, totalPages } = pagination;
  return (
    <div className="cat-pagination">
      <span>
        Всего записей: <strong>{total}</strong>
      </span>
      <label>
        На странице{" "}
        <select
          value={limit}
          onChange={(e) => onLimit(Number(e.target.value))}
          disabled={busy}
        >
          {[10, 20, 50, 100].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <div className="cat-pages">
        <button
          className="cat-icon"
          aria-label="Предыдущая страница"
          disabled={busy || page <= 1}
          onClick={() => onPage(page - 1)}
        >
          <FiChevronLeft />
        </button>
        <span>
          {page} / {Math.max(1, totalPages)}
        </span>
        <button
          className="cat-icon"
          aria-label="Следующая страница"
          disabled={busy || page >= totalPages}
          onClick={() => onPage(page + 1)}
        >
          <FiChevronRight />
        </button>
      </div>
    </div>
  );
}
export function StatusBadge({
  active,
  inactiveLabel = "Неактивна",
}: {
  active: boolean;
  inactiveLabel?: string;
}) {
  return (
    <span className={`cat-badge ${active ? "cat-badge-active" : ""}`}>
      <i />
      {active ? "Активно" : inactiveLabel}
    </span>
  );
}
export function RowActions({
  name,
  active,
  edit,
  toggle,
  restoreDisabled = false,
}: {
  name: string;
  active: boolean;
  edit: () => void;
  toggle: () => void;
  restoreDisabled?: boolean;
}) {
  return (
    <div className="cat-actions">
      <button
        className="cat-icon"
        aria-label={`Редактировать ${name}`}
        title="Редактировать"
        onClick={edit}
      >
        <FiEdit2 />
      </button>
      <button
        className="cat-icon"
        disabled={!active && restoreDisabled}
        aria-label={`${active ? "Отключить" : "Восстановить"} ${name}`}
        title={
          !active && restoreDisabled
            ? "Сначала активируйте специальность"
            : active
              ? "Отключить"
              : "Восстановить"
        }
        onClick={toggle}
      >
        {active ? <FiArchive /> : <FiRotateCcw />}
      </button>
    </div>
  );
}
export function CatalogEmpty({
  text,
  children,
}: {
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className="cat-empty">
      <span className="nl-feature-icon">
        <FiInbox />
      </span>
      <strong>{text}</strong>
      {children}
    </div>
  );
}
export function CatalogError({
  message,
  retry,
}: {
  message: string;
  retry?: () => void;
}) {
  return (
    <div className="cat-error" role="alert">
      <span>{message}</span>
      {retry && (
        <button className="cat-secondary" onClick={retry}>
          Повторить
        </button>
      )}
    </div>
  );
}
