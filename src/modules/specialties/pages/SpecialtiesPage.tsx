import SmartTable from "../../../shared/ui/table/SmartTable";
import { useState } from "react";
import { FiPlus, FiBookOpen } from "react-icons/fi";
import { Link } from "react-router";
import { useAuth } from "../../auth/context/auth.context";
import { apiError } from "../../../shared/api/http";
import {
  CatalogFilters,
  CatalogPagination,
  CatalogEmpty,
  CatalogError,
  RowActions,
  StatusBadge,
} from "../../../shared/ui/catalog/CatalogControls";
import { ConfirmStatus } from "../../../shared/ui/catalog/CatalogDialog";
import { useSpecialties, useSpecialtiesActions } from "../hooks/useSpecialties";
import SpecialtyForm from "../components/SpecialtyForm";
import type {
  Specialty,
  SpecialtyParams,
  SpecialtySort,
  SpecialtyInput,
} from "../types/specialties.types";
const initial: SpecialtyParams = {
  search: "",
  status: "all",
  page: 1,
  limit: 20,
  sortBy: "name",
  sortOrder: "asc",
};
const sorts: { value: SpecialtySort; title: string }[] = [
  { value: "name", title: "По названию" },
  { value: "code", title: "По коду" },
  { value: "createdAt", title: "По дате создания" },
  { value: "updatedAt", title: "По дате изменения" },
];
export default function SpecialtiesPage() {
  const { user } = useAuth();
  const [params, setParams] = useState(initial);
  const [form, setForm] = useState<{ item: Specialty | null } | null>(null);
  const [target, setTarget] = useState<Specialty | null>(null);
  const [notice, setNotice] = useState("");
  const query = useSpecialties(user?.id ?? "", params);
  const actions = useSpecialtiesActions(user?.id ?? "");
  const busy = actions.save.isPending || actions.status.isPending;
  function change(patch: Partial<SpecialtyParams>) {
    setParams((old) => ({ ...old, ...patch, page: 1 }));
  }
  function open(item: Specialty | null) {
    actions.save.reset();
    setNotice("");
    setForm({ item });
  }
  function toggle(item: Specialty) {
    actions.status.reset();
    setNotice("");
    setTarget(item);
  }
  function save(input: SpecialtyInput) {
    if (!form || busy) return;
    actions.save.mutate(
      { id: form.item?.id ?? null, input },
      {
        onSuccess: () => {
          setNotice(
            form.item ? "Специальность обновлена" : "Специальность создана",
          );
          setForm(null);
        },
      },
    );
  }
  function confirm() {
    if (!target || busy) return;
    actions.status.mutate(
      { id: target.id, isActive: !target.isActive },
      {
        onSuccess: () => {
          setNotice(
            target.isActive
              ? "Специальность деактивирована"
              : "Специальность восстановлена",
          );
          setTarget(null);
        },
      },
    );
  }
  if (user?.role !== "ADMIN") return null;
  return (
    <section className="nl-page cat-page">
      <div className="nl-page-title">
        <div>
          <p className="nl-kicker">Управление · Справочники</p>
          <h1>Специальности</h1>
          <p>Направления обучения и связанные учебные группы.</p>
        </div>
        <button className="cat-primary" onClick={() => open(null)}>
          <FiPlus /> Добавить специальность
        </button>
      </div>
      <div className="cat-summary nl-panel">
        <span className="nl-feature-icon">
          <FiBookOpen />
        </span>
        <div>
          <strong>{query.data ? query.data.pagination.total : "—"}</strong>
          <p>
            {params.search || params.status !== "all"
              ? "Записей по фильтрам"
              : "Всего специальностей"}
          </p>
        </div>
        <Link className="cat-secondary" to="/groups">
          Учебные группы →
        </Link>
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
        />
        {query.isPending && (
          <div className="cat-loading" role="status">
            <span className="spinner" /> Загрузка специальностей…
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
              <SmartTable
                data={query.data.items}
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
                    change({
                      sortBy: s.field as SpecialtySort,
                      sortOrder: s.order,
                    });
                }}
                scrollHeight="min(62dvh, 660px)"
                columns={[
                  {
                    key: "col0",
                    sortField: "name",
                    header: "Специальность",
                    render: (item) => (
                      <>
                        <strong>{item.name}</strong>
                        {item.description && (
                          <p
                            className="cat-row-description"
                            title={item.description}
                          >
                            {item.description}
                          </p>
                        )}
                      </>
                    ),
                  },
                  {
                    key: "col1",
                    sortField: "code",
                    header: "Код",
                    render: (item) => (
                      <>
                        <span className="cat-code">{item.code}</span>
                      </>
                    ),
                  },
                  {
                    key: "col2",
                    header: "Группы",
                    render: (item) => (
                      <>
                        <span className="cat-number">{item.groupCount}</span>
                      </>
                    ),
                  },
                  {
                    key: "col3",
                    header: "Статус",
                    render: (item) => (
                      <>
                        <StatusBadge active={item.isActive} />
                      </>
                    ),
                  },
                  {
                    key: "col4",
                    header: "Действия",
                    align: "right",
                    render: (item) => (
                      <>
                        <RowActions
                          name={item.name}
                          active={item.isActive}
                          edit={() => open(item)}
                          toggle={() => toggle(item)}
                        />
                      </>
                    ),
                  },
                ]}
              />
            ) : (
              <CatalogEmpty text="Специальности не найдены">
                {params.search || params.status !== "all" ? (
                  <p>Попробуйте изменить фильтры.</p>
                ) : (
                  <button className="cat-primary" onClick={() => open(null)}>
                    <FiPlus /> Создать специальность
                  </button>
                )}
              </CatalogEmpty>
            )}
            <CatalogPagination
              pagination={query.data.pagination}
              onPage={(page) => setParams((old) => ({ ...old, page }))}
              onLimit={(limit) => change({ limit })}
              busy={query.isFetching}
            />
          </>
        )}
      </section>
      {form && (
        <SpecialtyForm
          key={form.item?.id ?? "new"}
          item={form.item}
          save={save}
          close={() => setForm(null)}
          busy={busy}
          error={
            actions.save.isError ? apiError(actions.save.error).message : ""
          }
        />
      )}
      {target && (
        <ConfirmStatus
          title={
            target.isActive
              ? "Деактивировать специальность?"
              : "Восстановить специальность?"
          }
          text={
            target.isActive
              ? `«${target.name}»: новые студенты не смогут зарегистрироваться в связанных группах. Существующие данные сохранятся.`
              : `«${target.name}»: активные учебные группы снова будут доступны при регистрации.`
          }
          action={target.isActive ? "Деактивировать" : "Восстановить"}
          danger={target.isActive}
          busy={busy}
          error={
            actions.status.isError ? apiError(actions.status.error).message : ""
          }
          close={() => setTarget(null)}
          confirm={confirm}
        />
      )}
    </section>
  );
}
