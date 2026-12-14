import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type MouseEvent,
} from "react";
import { OverlayScrollbarsComponent } from "overlayscrollbars-react";
import "overlayscrollbars/overlayscrollbars.css";
import "./SmartTable.css";
import "./SmartTableScrollbars.css";
export type SortState = { field: string | null; order: "asc" | "desc" | null };
export type SmartColumn<T> = {
  key?: string;
  field?: string;
  header: string;
  sortField?: string;
  sortable?: boolean;
  sortValue?: (row: T) => unknown;
  render?: (row: T, index: number) => ReactNode;
  width?: number | string;
  minWidth?: number | string;
  align?: "left" | "center" | "right";
  className?: string;
};
export type SmartTableProps<T> = {
  data: readonly T[];
  columns: readonly SmartColumn<T>[];
  dataKey?: string;
  mode?: "basic" | "sort" | "checkbox" | "sort-checkbox";
  sortable?: boolean;
  selectable?: boolean;
  removableSort?: boolean;
  defaultSortField?: string;
  defaultSortOrder?: "asc" | "desc";
  sortState?: SortState;
  serverSort?: boolean;
  onSort?: (state: SortState) => void;
  selectedKeys?: readonly (string | number)[];
  defaultSelectedKeys?: readonly (string | number)[];
  onSelectionChange?: (rows: T[], keys: string[]) => void;
  selectOnRowClick?: boolean;
  isRowSelectable?: (row: T) => boolean;
  emptyText?: string;
  emptyDescription?: string;
  className?: string;
  compact?: boolean;
  striped?: boolean;
  stickyHeader?: boolean;
  minWidth?: number | string;
  scrollHeight?: number | string | null;
  scrollbarAutoHideDelay?: number;
  accentColor?: string;
  surfaceColor?: string;
  headerColor?: string;
  borderColor?: string;
  textColor?: string;
  mutedColor?: string;
  rowClassName?: (row: T, index: number) => string;
  onRowClick?: (
    row: T,
    index: number,
    event: MouseEvent<HTMLTableRowElement>,
  ) => void;
};
function getByPath(value: unknown, path?: string): unknown {
  return path
    ?.split(".")
    .reduce<unknown>(
      (acc, key) =>
        acc !== null && typeof acc === "object"
          ? (acc as Record<string, unknown>)[key]
          : undefined,
      value,
    );
}
function normalize(value: unknown): string | number | null {
  if (value == null) return null;
  if (value instanceof Date) return value.getTime();
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "boolean") return Number(value);
  const text = String(value).trim();
  const n = Number(text.replace(/\s/g, "").replace(",", "."));
  return text && Number.isFinite(n) ? n : text.toLocaleLowerCase("ru");
}
const collator = new Intl.Collator("ru", {
  numeric: true,
  sensitivity: "base",
});
function compare(
  a: ReturnType<typeof normalize>,
  b: ReturnType<typeof normalize>,
  order: "asc" | "desc",
) {
  if (a === null) return b === null ? 0 : 1;
  if (b === null) return -1;
  const result =
    typeof a === "number" && typeof b === "number"
      ? a - b
      : collator.compare(String(a), String(b));
  return order === "asc" ? result : -result;
}
function Check({
  checked,
  mixed = false,
  disabled = false,
  change,
  label,
}: {
  checked: boolean;
  mixed?: boolean;
  disabled?: boolean;
  change: () => void;
  label: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = mixed;
  }, [mixed]);
  return (
    <input
      ref={ref}
      type="checkbox"
      className="smart-table__checkbox"
      checked={checked}
      disabled={disabled}
      aria-label={label}
      onChange={change}
    />
  );
}
const classes = (...values: (string | false | undefined)[]) =>
  values.filter(Boolean).join(" ");
export default function SmartTable<T>({
  data,
  columns,
  dataKey = "id",
  mode = "sort",
  sortable,
  selectable,
  removableSort = true,
  defaultSortField,
  defaultSortOrder = "asc",
  sortState,
  serverSort = false,
  onSort,
  selectedKeys,
  defaultSelectedKeys = [],
  onSelectionChange,
  selectOnRowClick = false,
  isRowSelectable,
  emptyText = "Нет данных",
  emptyDescription = "",
  className,
  compact = true,
  striped = false,
  stickyHeader = true,
  minWidth = 650,
  scrollHeight = null,
  scrollbarAutoHideDelay = 900,
  accentColor = "var(--nl-accent, #7465d8)",
  surfaceColor = "var(--nl-surface, #fff)",
  headerColor = "#faf9fd",
  borderColor = "var(--nl-line, #e7e6ef)",
  textColor = "var(--nl-ink, #26263a)",
  mutedColor = "var(--nl-muted, #73758b)",
  rowClassName,
  onRowClick,
}: SmartTableProps<T>) {
  const canSort = sortable ?? (mode === "sort" || mode === "sort-checkbox");
  const canSelect =
    selectable ?? (mode === "checkbox" || mode === "sort-checkbox");
  const [internalSort, setSort] = useState<SortState>({
    field: defaultSortField ?? null,
    order: defaultSortField ? defaultSortOrder : null,
  });
  const sort = sortState ?? internalSort;
  const [internalSelection, setSelection] =
    useState<readonly (string | number)[]>(defaultSelectedKeys);
  const selected = useMemo(
    () => new Set((selectedKeys ?? internalSelection).map(String)),
    [selectedKeys, internalSelection],
  );
  const keyOf = (row: T) => String(getByPath(row, dataKey));
  const available = data.filter((row) => isRowSelectable?.(row) ?? true);
  const all =
    canSelect &&
    available.length > 0 &&
    available.every((row) => selected.has(keyOf(row)));
  const mixed =
    canSelect && !all && available.some((row) => selected.has(keyOf(row)));
  const sorted = useMemo(() => {
    if (!canSort || serverSort || !sort.field || !sort.order) return data;
    const col = columns.find((c) => (c.sortField ?? c.field) === sort.field);
    if (!col) return data;
    const order = sort.order;
    const value = (row: T) =>
      normalize(
        col.sortValue
          ? col.sortValue(row)
          : getByPath(row, col.sortField ?? col.field),
      );
    return data
      .map((row, index) => ({ row, index }))
      .sort(
        (a, b) =>
          compare(value(a.row), value(b.row), order) || a.index - b.index,
      )
      .map((x) => x.row);
  }, [canSort, columns, data, serverSort, sort.field, sort.order]);
  function emit(next: Set<string>) {
    const keys = [...next];
    if (selectedKeys === undefined) setSelection(keys);
    onSelectionChange?.(
      data.filter((row) => next.has(keyOf(row))),
      keys,
    );
  }
  function toggle(row: T) {
    if (!canSelect || !(isRowSelectable?.(row) ?? true)) return;
    const next = new Set(selected);
    const key = keyOf(row);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    emit(next);
  }
  function toggleAll() {
    const next = new Set(selected);
    available.forEach((row) => {
      if (all) next.delete(keyOf(row));
      else next.add(keyOf(row));
    });
    emit(next);
  }
  function changeSort(field: string) {
    const order =
      sort.field !== field
        ? "asc"
        : sort.order === "asc"
          ? "desc"
          : sort.order === "desc" && removableSort
            ? null
            : "asc";
    const next: SortState = { field: order ? field : null, order };
    if (!sortState) setSort(next);
    onSort?.(next);
  }
  function cell(c: SmartColumn<T>, row: T, index: number): ReactNode {
    if (c.render) return c.render(row, index);
    const v = getByPath(row, c.field);
    return v == null
      ? "—"
      : typeof v === "string" || typeof v === "number"
        ? v
        : typeof v === "boolean"
          ? v
            ? "Да"
            : "Нет"
          : v instanceof Date
            ? v.toLocaleString("ru")
            : "—";
  }
  const style = {
    "--st-accent": accentColor,
    "--st-surface": surfaceColor,
    "--st-header": headerColor,
    "--st-border": borderColor,
    "--st-text": textColor,
    "--st-muted": mutedColor,
  } as CSSProperties;
  return (
    <div
      className={classes(
        "smart-table",
        compact && "smart-table--compact",
        striped && "smart-table--striped",
        stickyHeader && "smart-table--sticky",
        className,
      )}
      style={style}
    >
      <OverlayScrollbarsComponent
        defer
        element="div"
        className="smart-table__scroll"
        style={scrollHeight ? { maxHeight: scrollHeight } : undefined}
        options={{
          overflow: { x: "scroll", y: "scroll" },
          scrollbars: {
            theme: "os-theme-smart-table",
            visibility: "auto",
            autoHide: "scroll",
            autoHideDelay: scrollbarAutoHideDelay,
            autoHideSuspend: true,
            dragScroll: true,
          },
        }}
      >
        <table className="smart-table__table" style={{ minWidth }}>
          <thead className="smart-table__head">
            <tr>
              {canSelect && (
                <th
                  scope="col"
                  className="smart-table__head-cell smart-table__select-cell"
                >
                  <Check
                    checked={all}
                    mixed={mixed}
                    disabled={!available.length}
                    change={toggleAll}
                    label="Выбрать строки текущей страницы"
                  />
                </th>
              )}
              {columns.map((c) => {
                const field = c.sortField ?? c.field;
                const enabled =
                  canSort && c.sortable !== false && Boolean(field);
                const active = sort.field === field ? sort.order : null;
                return (
                  <th
                    scope="col"
                    key={c.key ?? c.field ?? c.header}
                    className={classes(
                      "smart-table__head-cell",
                      enabled && "smart-table__head-cell--sortable",
                      c.align && `smart-table__cell--${c.align}`,
                    )}
                    style={{ width: c.width, minWidth: c.minWidth }}
                    aria-sort={
                      enabled
                        ? active === "asc"
                          ? "ascending"
                          : active === "desc"
                            ? "descending"
                            : "none"
                        : undefined
                    }
                  >
                    {enabled && field ? (
                      <button
                        type="button"
                        className="smart-table__sort"
                        onClick={() => changeSort(field)}
                      >
                        <span className="smart-table__head-title">
                          {c.header}
                        </span>
                        <span
                          aria-hidden="true"
                          className={classes(
                            "smart-table__sort-icon",
                            Boolean(active) && "smart-table__sort-icon--active",
                          )}
                        >
                          {active === "asc"
                            ? "▲"
                            : active === "desc"
                              ? "▼"
                              : "↕"}
                        </span>
                      </button>
                    ) : (
                      c.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="smart-table__body">
            {sorted.length ? (
              sorted.map((row, index) => {
                const key = keyOf(row);
                const allowed = isRowSelectable?.(row) ?? true;
                const checked = canSelect && selected.has(key);
                return (
                  <tr
                    key={key}
                    className={classes(
                      "smart-table__row",
                      checked && "smart-table__row--selected",
                      !allowed && "smart-table__row--disabled",
                      rowClassName?.(row, index),
                      Boolean(onRowClick || selectOnRowClick) &&
                        "cursor-pointer",
                    )}
                    data-selected={checked ? "" : undefined}
                    onClick={(event) => {
                      if (
                        event.target instanceof Element &&
                        event.target.closest(
                          "button,a,input,select,textarea,label,[role=button]",
                        )
                      )
                        return;
                      onRowClick?.(row, index, event);
                      if (selectOnRowClick) toggle(row);
                    }}
                  >
                    {canSelect && (
                      <td className="smart-table__cell smart-table__select-cell">
                        <Check
                          checked={checked}
                          disabled={!allowed}
                          change={() => toggle(row)}
                          label={`Выбрать строку ${index + 1}`}
                        />
                      </td>
                    )}
                    {columns.map((c) => (
                      <td
                        key={c.key ?? c.field ?? c.header}
                        className={classes(
                          "smart-table__cell",
                          c.align && `smart-table__cell--${c.align}`,
                          c.className,
                        )}
                      >
                        {cell(c, row, index)}
                      </td>
                    ))}
                  </tr>
                );
              })
            ) : (
              <tr>
                <td
                  colSpan={Math.max(1, columns.length + Number(canSelect))}
                  className="smart-table__empty-cell"
                >
                  <div className="smart-table__empty">
                    <span
                      className="smart-table__empty-icon"
                      aria-hidden="true"
                    >
                      ≡
                    </span>
                    <strong className="smart-table__empty-title">
                      {emptyText}
                    </strong>
                    {emptyDescription && (
                      <p className="smart-table__empty-description">
                        {emptyDescription}
                      </p>
                    )}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </OverlayScrollbarsComponent>
    </div>
  );
}
