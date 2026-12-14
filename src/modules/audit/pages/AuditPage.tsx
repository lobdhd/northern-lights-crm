import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../auth/context/auth.context";
import { Workspace, QueryState, PageNav, usePaging, dateText, localIso } from "../../../shared/ui/workspace/Workspace";
import SmartTable from "../../../shared/ui/table/SmartTable";
import { CatalogDialog } from "../../../shared/ui/catalog/CatalogDialog";
import { auditApi } from "../api/audit.api";
import { targetLabels, outcomeLabels, type AuditFilter, type AuditLog } from "../types/audit.types";
function actor(row: AuditLog) { return row.actorUser ? `${row.actorUser.lastName} ${row.actorUser.firstName} (${row.actorUser.username})` : "Система"; }
export default function AuditPage() {
  const { user } = useAuth();
  const paging = usePaging();
  const [filter, setFilter] = useState<Omit<AuditFilter, "page" | "limit">>({});
  const [formKey, setFormKey] = useState(0);
  const [selected, select] = useState<string | null>(null);
  const query = useQuery({
    queryKey: ["audit", user?.id, filter, paging.page, paging.limit],
    queryFn: ({ signal }) => auditApi.list({ ...filter, page: paging.page, limit: paging.limit }, signal)
  });
  const detail = useQuery({
    queryKey: ["audit-detail", user?.id, selected],
    queryFn: ({ signal }) => auditApi.get(selected!, signal),
    enabled: !!selected
  });
  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (field: string) => String(form.get(field) ?? "").trim() || undefined;
    setFilter({
      actorUserId: value("actorUserId"),
      targetId: value("targetId"),
      targetType: value("targetType"),
      action: value("action"),
      outcome: value("outcome"),
      from: localIso(value("from") ?? ""),
      to: localIso(value("to") ?? "")
    });
    paging.setPage(1);
  }
  return (<Workspace
    title="Журнал действий"
    actions={
      <button onClick={() => void query.refetch()}>Обновить</button>
    }
  >
    <form
      key={formKey}
      className="nl-ws-toolbar"
      onSubmit={apply}
    >
      <label>Объект
        <select name="targetType">
          <option value="">Все</option>
          {Object.entries(targetLabels).map(([key, label]) => <option key={key} value={key}>
            {label}
          </option>)}
        </select>
      </label>
      <label>Результат
        <select name="outcome">
          <option value="">Все</option>
          {Object.entries(outcomeLabels).map(([key, label]) => <option key={key} value={key}>
            {label}
          </option>)}
        </select>
      </label>
      <label>Действие
        <input
          name="action"
          maxLength={100}
          placeholder="Точный код действия"
        />
      </label>
      <label>UUID исполнителя
        <input name="actorUserId" maxLength={36} />
      </label>
      <label>UUID объекта
        <input name="targetId" maxLength={36} />
      </label>
      <label>С
        <input type="datetime-local" name="from" />
      </label>
      <label>До
        <input type="datetime-local" name="to" />
      </label>
      <button className="nl-ws-primary" type="submit">Применить</button>
      <button
        type="button"
        onClick={() => {
          setFilter({});
          paging.setPage(1);
          setFormKey(value => value + 1);
        }}
      >Сбросить</button>
    </form>
    <QueryState
      pending={query.isPending}
      error={query.error}
      retry={() => void query.refetch()}
    />
    {query.data && !query.isError && <>
      <SmartTable<AuditLog>
        data={query.data.items}
        mode="basic"
        columns={[
          { field: "createdAt", header: "Время", render: row => dateText(row.createdAt) },
          { key: "actor", header: "Исполнитель", render: actor },
          { field: "action", header: "Действие" },
          { field: "targetType", header: "Объект", render: row => targetLabels[row.targetType] },
          { field: "outcome", header: "Результат", render: row => outcomeLabels[row.outcome] },
          { key: "detail", header: "Детали", render: row => <button onClick={() => select(row.id)}>Открыть</button> },
        ]}
      />
      <PageNav
        data={query.data}
        paging={paging}
        busy={query.isFetching}
      />
    </>}
    {selected && <CatalogDialog
      title="Запись аудита"
      busy={false}
      close={() => select(null)}
    >
      <div className="cat-form">
        <QueryState
          pending={detail.isPending}
          error={detail.error}
          retry={() => void detail.refetch()}
        />
        {detail.data && !detail.isError && <>
          <p>Время:
            {dateText(detail.data.createdAt)}
          </p>
          <p>Исполнитель:
            {actor(detail.data)}
          </p>
          <p>Действие:
            {detail.data.action}
          </p>
          <p>Результат:
            {outcomeLabels[detail.data.outcome]}
          </p>
          <p>Объект:
            {targetLabels[detail.data.targetType]}
          </p>
          <p>UUID объекта:
            {detail.data.targetId ?? "—"}
          </p>
          <p>UUID записи:
            {detail.data.id}
          </p>
        </>}
      </div>
    </CatalogDialog>}
  </Workspace>);
}
