export type CatalogStatus = "all" | "active" | "inactive";
export type SortOrder = "asc" | "desc";
export interface CatalogParams<S extends string> {
  search: string;
  status: CatalogStatus;
  page: number;
  limit: number;
  sortBy: S;
  sortOrder: SortOrder;
}
export interface CatalogPage<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
