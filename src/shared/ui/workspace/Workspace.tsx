import { useState, type ReactNode } from "react";
import { CatalogPagination } from "../catalog/CatalogControls";
import type { CatalogPage } from "../catalog/catalog.types";
import { apiError } from "../../api/http";
import "./workspace.css";
export function Workspace({ title, actions, children }: {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (<section className="nl-ws">
    <header className="nl-ws-heading">
      <h1>
        {title}
      </h1>
      {actions && <div className="nl-ws-actions">
        {actions}
      </div>}
    </header>
    {children}
  </section>);
}
export function QueryState({ pending, error, retry }: {
  pending: boolean;
  error: unknown;
  retry: () => void;
}) {
  if (pending)
    return <p role="status" className="nl-ws-muted">Загрузка…</p>;
  if (!error)
    return null;
  return (<div className="nl-ws-error" role="alert">
    {apiError(error).message}
    <button type="button" onClick={retry}>Повторить</button>
  </div>);
}
export function usePaging() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  function changeLimit(value: number) {
    setLimit(value);
    setPage(1);
  }
  return { page, limit, setPage, changeLimit };
}
export function PageNav({ data, paging, busy }: {
  data: CatalogPage<unknown>;
  paging: ReturnType<typeof usePaging>;
  busy: boolean;
}) {
  return (<CatalogPagination
    pagination={data.pagination}
    onPage={paging.setPage}
    onLimit={paging.changeLimit}
    busy={busy}
  />);
}
export function dateText(value?: string | null) {
  return value ? new Date(value).toLocaleString("ru-RU", { dateStyle: "short", timeStyle: "short" }) : "—";
}
export function localIso(value: string) {
  return value ? new Date(value).toISOString() : undefined;
}
