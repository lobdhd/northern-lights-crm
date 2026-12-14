import SmartTable from "../../../shared/ui/table/SmartTable";
import { useState } from "react";
import { FiPlus, FiLayers } from "react-icons/fi";
import { Link } from "react-router";
import { useAuth } from "../../auth/context/auth.context";
import { apiError } from "../../../shared/api/http";
import {
  CatalogFilters,
  CatalogPagination,
  CatalogError,
  CatalogEmpty,
  RowActions,
  StatusBadge,
} from "../../../shared/ui/catalog/CatalogControls";
import { ConfirmStatus } from "../../../shared/ui/catalog/CatalogDialog";
import { useSpecialtyOptions } from "../../specialties/hooks/useSpecialties";
import { useGroups, useGroupsActions } from "../hooks/useGroups";
import GroupForm from "../components/GroupForm";
import type {
  StudentGroup,
  GroupParams,
  GroupSort,
  GroupInput,
} from "../types/groups.types";
const initial: GroupParams = {
  search: "",
  status: "all",
  page: 1,
  limit: 20,
  sortBy: "code",
  sortOrder: "asc",
};
const sorts: { value: GroupSort; title: string }[] = [
  { value: "code", title: "По коду" },
  { value: "admissionYear", title: "По году поступления" },
  { value: "graduationYear", title: "По году выпуска" },
  { value: "createdAt", title: "По дате создания" },
  { value: "updatedAt", title: "По дате изменения" },
];
export default function GroupsPage() {
  const { user } = useAuth();
  const userId = user?.id ?? "";
  const [params, setParams] = useState(initial);
  const [form, setForm] = useState<{ item: StudentGroup | null } | null>(null);
  const [target, setTarget] = useState<StudentGroup | null>(null);
  const [notice, setNotice] = useState("");
  const query = useGroups(userId, params);
  const options = useSpecialtyOptions(userId);
  const actions = useGroupsActions(userId);
  const busy = actions.save.isPending || actions.status.isPending;
  const canCreate = Boolean(options.data?.some((s) => s.isActive));
  function change(patch: Partial<GroupParams>) {
    setParams((old) => ({ ...old, ...patch, page: 1 }));
  }
  function specialtyFilter(value: string) {
    setParams((old) => {
      const next = { ...old, page: 1 };
      if (value) next.specialtyId = value;
      else delete next.specialtyId;
      return next;
    });
  }
  function yearFilter(
    field: "admissionYear" | "graduationYear",
    value: string,
  ) {
    setParams((old) => {
      const next = { ...old, page: 1 };
      const year = Number(value);
      if (value && Number.isInteger(year) && year >= 1900 && year <= 2100)
        next[field] = year;
      else delete next[field];
      return next;
    });
  }
  function open(item: StudentGroup | null) {
    actions.save.reset();
    setNotice("");
    setForm({ item });
  }
  function toggle(item: StudentGroup) {
    actions.status.reset();
    setNotice("");
    setTarget(item);
  }
  function save(input: GroupInput) {
    if (!form || busy) return;
    actions.save.mutate(
      { id: form.item?.id ?? null, input },
      {
        onSuccess: () => {
          setNotice(form.item ? "Группа обновлена" : "Группа создана");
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
            target.isActive ? "Группа архивирована" : "Группа восстановлена",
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
          <h1>Учебные группы</h1>
          <p>Группы колледжа и доступность регистрации студентов.</p>
        </div>
        <button
          className="cat-primary"
          disabled={!canCreate || options.isError}
          onClick={() => open(null)}
        >
          <FiPlus /> Добавить группу
        </button>
      </div>
      <div className="cat-summary nl-panel">
        <span className="nl-feature-icon">
          <FiLayers />
        </span>
        <div>
          <strong>{query.data ? query.data.pagination.total : "—"}</strong>
          <p>
            {params.search ||
            params.status !== "all" ||
            params.specialtyId ||
            params.admissionYear ||
            params.graduationYear
              ? "Записей по фильтрам"
              : "Всего учебных групп"}
          </p>
        </div>
        <Link className="cat-secondary" to="/specialties">
          Специальности →
        </Link>
      </div>
      {options.isError && (
        <CatalogError
          message={`Не удалось загрузить специальности: ${apiError(options.error).message}`}
          retry={() => void options.refetch()}
        />
      )}
      {options.isSuccess && !canCreate && (
        <div className="cat-info">
          Для создания группы необходима активная специальность.{" "}
          <Link to="/specialties">Перейти в справочник</Link>
        </div>
      )}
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
          placeholder="Группа или специальность"
          refreshing={query.isFetching}
          refresh={() => {
            void query.refetch();
            void options.refetch();
          }}
        >
          <select
            aria-label="Специальность"
            value={params.specialtyId ?? ""}
            onChange={(e) => specialtyFilter(e.target.value)}
            disabled={!options.data}
          >
            <option value="">Все специальности</option>
            {options.data?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} — {s.name}
                {s.isActive ? "" : " (неактивна)"}
              </option>
            ))}
          </select>
        </CatalogFilters>
        <div className="cat-year-filters">
          <label>
            Поступление{" "}
            <select
              value={params.admissionYear ?? ""}
              onChange={(e) => yearFilter("admissionYear", e.target.value)}
            >
              <option value="">Все годы</option>
              {Array.from({ length: 201 }, (_, i) => 2100 - i).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
          <label>
            Выпуск{" "}
            <select
              value={params.graduationYear ?? ""}
              onChange={(e) => yearFilter("graduationYear", e.target.value)}
            >
              <option value="">Все годы</option>
              {Array.from({ length: 201 }, (_, i) => 2100 - i).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
          <button
            className="cat-secondary"
            onClick={() =>
              setParams((old) => {
                const next = { ...old, page: 1 };
                delete next.admissionYear;
                delete next.graduationYear;
                delete next.specialtyId;
                return next;
              })
            }
          >
            Сбросить доп. фильтры
          </button>
        </div>
        {query.isPending && (
          <div className="cat-loading" role="status">
            <span className="spinner" /> Загрузка групп…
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
                      sortBy: s.field as GroupSort,
                      sortOrder: s.order,
                    });
                }}
                scrollHeight="min(62dvh, 660px)"
                columns={[
                  {
                    key: "col0",
                    sortField: "code",
                    header: "Группа",
                    render: (item) => (
                      <>
                        <strong className="cat-code">{item.code}</strong>
                      </>
                    ),
                  },
                  {
                    key: "col1",
                    header: "Специальность",
                    render: (item) => (
                      <>
                        <strong>{item.specialty.name}</strong>
                        <p className="cat-row-description">
                          {item.specialty.code}
                        </p>
                      </>
                    ),
                  },
                  {
                    key: "col2",
                    sortField: "admissionYear",
                    header: "Поступление / выпуск",
                    render: (item) => (
                      <>
                        {item.admissionYear ?? "—"}/{" "}
                        {item.graduationYear ?? "—"}
                      </>
                    ),
                  },
                  {
                    key: "col3",
                    header: "Студенты",
                    render: (item) => <>{item.studentCount}</>,
                  },
                  {
                    key: "col4",
                    header: "Статус",
                    render: (item) => (
                      <>
                        <StatusBadge
                          active={item.isActive}
                          inactiveLabel="В архиве"
                        />
                      </>
                    ),
                  },
                  {
                    key: "col5",
                    header: "Регистрация",
                    render: (item) => (
                      <>
                        <span
                          className={
                            item.registrationAvailable
                              ? "cat-available"
                              : "cat-unavailable"
                          }
                        >
                          {item.registrationAvailable ? "Открыта" : "Закрыта"}
                        </span>
                        {item.isActive && !item.specialty.isActive && (
                          <p className="cat-row-description">
                            Специальность отключена
                          </p>
                        )}
                      </>
                    ),
                  },
                  {
                    key: "col6",
                    header: "Действия",
                    align: "right",
                    render: (item) => (
                      <>
                        <RowActions
                          name={item.code}
                          active={item.isActive}
                          restoreDisabled={!item.specialty.isActive}
                          edit={() => open(item)}
                          toggle={() => toggle(item)}
                        />
                      </>
                    ),
                  },
                ]}
              />
            ) : (
              <CatalogEmpty text="Учебные группы не найдены">
                <p>Создайте группу или измените фильтры.</p>
                {canCreate && (
                  <button className="cat-primary" onClick={() => open(null)}>
                    <FiPlus /> Создать группу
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
        <GroupForm
          key={form.item?.id ?? "new"}
          item={form.item}
          options={options.data ?? []}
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
            target.isActive ? "Архивировать группу?" : "Восстановить группу?"
          }
          text={
            target.isActive
              ? `Группа «${target.code}» исчезнет из формы регистрации. Студенты и их данные сохранятся.`
              : `Группа «${target.code}» снова будет доступна для регистрации при активной специальности.`
          }
          action={target.isActive ? "Архивировать" : "Восстановить"}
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
