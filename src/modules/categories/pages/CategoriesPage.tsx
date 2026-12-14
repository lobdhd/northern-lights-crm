import { useState } from "react";
import { FiPlus } from "react-icons/fi";
import { useAuth } from "../../auth/context/auth.context";
import { apiError } from "../../../shared/api/http";
import {
  CatalogFilters,
  CatalogPagination,
  CatalogError,
  RowActions,
  StatusBadge,
} from "../../../shared/ui/catalog/CatalogControls";
import { ConfirmStatus } from "../../../shared/ui/catalog/CatalogDialog";
import SmartTable from "../../../shared/ui/table/SmartTable";
import { useCategories, useCategoryActions } from "../hooks/useCategories";
import CategoryForm from "../components/CategoryForm";
import {
  priorityLabels,
  type Category,
  type CategoryInput,
  type CategoryParams,
  type CategorySort,
  type Priority,
} from "../types/categories.types";
const initial: CategoryParams = {
  search: "",
  status: "all",
  page: 1,
  limit: 20,
  sortBy: "sortOrder",
  sortOrder: "asc",
};
const sorts: { value: CategorySort; title: string }[] = [
  { value: "sortOrder", title: "По порядку" },
  { value: "name", title: "По названию" },
  { value: "code", title: "По коду" },
  { value: "createdAt", title: "По созданию" },
  { value: "updatedAt", title: "По изменению" },
];
export default function CategoriesPage() {
  const { user } = useAuth();
  const [params, setParams] = useState(initial);
  const [form, setForm] = useState<{ item: Category | null } | null>(null);
  const [target, setTarget] = useState<Category | null>(null);
  const [notice, setNotice] = useState("");
  const query = useCategories(user?.role === "ADMIN" ? user.id : "", params);
  const actions = useCategoryActions();
  const busy = actions.save.isPending || actions.status.isPending;
  function change(patch: Partial<CategoryParams>) {
    setParams((old) => ({
      ...old,
      ...patch,
      ...(patch.search !== undefined
        ? { search: patch.search.slice(0, 150) }
        : {}),
      page: 1,
    }));
  }
  function open(item: Category | null) {
    actions.save.reset();
    setForm({ item });
    setNotice("");
  }
  function save(input: CategoryInput) {
    if (!form || busy) return;
    actions.save.mutate(
      { id: form.item?.id ?? null, input },
      {
        onSuccess: () => {
          setForm(null);
          setNotice("Категория сохранена");
        },
      },
    );
  }
  if (user?.role !== "ADMIN") return null;
  return (
    <section className="nl-page cat-page">
      <div className="nl-page-title">
        <div>
          <h1>Категории обращений</h1>
          <p>Справочник тем и приоритетов.</p>
        </div>
        <button className="cat-primary" onClick={() => open(null)}>
          <FiPlus /> Добавить категорию
        </button>
      </div>
      {notice && (
        <p className="cat-notice" role="status">
          {notice}
        </p>
      )}
      <section className="nl-panel cat-panel">
        <CatalogFilters
          params={params}
          change={change}
          sorts={sorts}
          placeholder="Код или название"
          refreshing={query.isFetching}
          refresh={() => void query.refetch()}
        >
          <select
            aria-label="Приоритет"
            value={params.defaultPriority ?? ""}
            onChange={(e) =>
              change({
                defaultPriority: (e.target.value || undefined) as
                  Priority | undefined,
              })
            }
          >
            <option value="">Все приоритеты</option>
            {Object.entries(priorityLabels).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </CatalogFilters>
        {query.isPending && <div className="cat-loading">Загрузка…</div>}
        {query.isError && (
          <CatalogError
            message={apiError(query.error).message}
            retry={() => void query.refetch()}
          />
        )}{" "}
        {query.data && (
          <>
            <SmartTable
              data={query.data.items}
              serverSort
              sortState={{ field: params.sortBy, order: params.sortOrder }}
              removableSort={false}
              onSort={(s) => {
                if (s.field && s.order)
                  change({
                    sortBy: s.field as CategorySort,
                    sortOrder: s.order,
                  });
              }}
              scrollHeight="min(62dvh, 660px)"
              columns={[
                {
                  field: "name",
                  header: "Категория",
                  render: (c) => (
                    <>
                      <strong>{c.name}</strong>
                      {c.description && (
                        <p
                          className="cat-row-description"
                          title={c.description}
                        >
                          {c.description}
                        </p>
                      )}
                    </>
                  ),
                },
                { field: "code", header: "Код" },
                {
                  key: "priority",
                  header: "Приоритет",
                  render: (c) => priorityLabels[c.defaultPriority],
                },
                { field: "sortOrder", header: "Порядок" },
                {
                  key: "status",
                  header: "Статус",
                  render: (c) => <StatusBadge active={c.isActive} />,
                },
                {
                  key: "actions",
                  header: "Действия",
                  align: "right",
                  render: (c) => (
                    <RowActions
                      name={c.name}
                      active={c.isActive}
                      edit={() => open(c)}
                      toggle={() => {
                        actions.status.reset();
                        setTarget(c);
                      }}
                    />
                  ),
                },
              ]}
            />
            <CatalogPagination
              pagination={query.data.pagination}
              busy={query.isFetching}
              onPage={(page) => setParams((old) => ({ ...old, page }))}
              onLimit={(limit) => change({ limit })}
            />
          </>
        )}
      </section>
      {form && (
        <CategoryForm
          key={form.item?.id ?? "new"}
          item={form.item}
          busy={busy}
          close={() => setForm(null)}
          save={save}
          error={
            actions.save.isError ? apiError(actions.save.error).message : ""
          }
        />
      )}{" "}
      {target && (
        <ConfirmStatus
          title={
            target.isActive
              ? "Деактивировать категорию?"
              : "Восстановить категорию?"
          }
          text="Существующие обращения сохраняются. Неактивная категория недоступна при создании новых обращений."
          action={target.isActive ? "Деактивировать" : "Восстановить"}
          busy={busy}
          danger={target.isActive}
          error={
            actions.status.isError ? apiError(actions.status.error).message : ""
          }
          close={() => setTarget(null)}
          confirm={() =>
            actions.status.mutate(
              { id: target.id, isActive: !target.isActive },
              {
                onSuccess: () => {
                  setTarget(null);
                  setNotice("Статус обновлён");
                },
              },
            )
          }
        />
      )}
    </section>
  );
}
