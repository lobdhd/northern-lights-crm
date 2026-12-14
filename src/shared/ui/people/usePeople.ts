import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { groupsApi } from "../../../modules/groups/api/groups.api";
import { useSpecialtyOptions } from "../../../modules/specialties/hooks/useSpecialties";
import { defaultList, type ListParams } from "./people.types";
import type { StudentGroup } from "../../../modules/groups/types/groups.types";
import type { CatalogPage } from "../catalog/catalog.types";
export function usePeopleList<T>(
  key: string,
  userId: string,
  load: (p: ListParams, signal?: AbortSignal) => Promise<CatalogPage<T>>,
  initial: ListParams = defaultList,
) {
  const [params, setParams] = useState(initial);
  const query = useQuery({
    queryKey: [key, userId, params],
    queryFn: ({ signal }) => load(params, signal),
    enabled: Boolean(userId),
  });
  const totalPages = query.data?.pagination.totalPages;
  useEffect(() => {
    if (totalPages !== undefined)
      setParams((old) =>
        old.page > Math.max(1, totalPages)
          ? { ...old, page: Math.max(1, totalPages) }
          : old,
      );
  }, [totalPages]);
  const change = (patch: Partial<ListParams>) =>
    setParams((old) => ({ ...old, ...patch, page: patch.page ?? 1 }));
  return { params, query, change };
}
export function useGroupOptions(userId: string, enabled = true) {
  return useQuery({
    queryKey: ["catalog", userId, "people-group-options"],
    enabled: Boolean(userId) && enabled,
    queryFn: async ({ signal }) => {
      const items: StudentGroup[] = [];
      let page = 1;
      do {
        const result = await groupsApi.list(
          {
            search: "",
            status: "all",
            sortBy: "code",
            sortOrder: "asc",
            limit: 100,
            page,
          },
          signal,
        );
        items.push(...result.items);
        if (page >= result.pagination.totalPages) break;
        page++;
      } while (!signal.aborted);
      signal.throwIfAborted();
      return Array.from(new Map(items.map((item) => [item.id, item])).values());
    },
  });
}
export { useSpecialtyOptions };
export function usePeopleInvalidation() {
  const client = useQueryClient();
  return async () => {
    await client.invalidateQueries({
      predicate: (query) =>
        [
          "users",
          "students",
          "psychologists",
          "psychologists-available",
          "psychologist-me",
          "psychologist-workload",
          "student-me",
          "groups",
          "specialties",
          "people-group-options",
          "catalog",
          "dashboard",
          "registration-options",
        ].some((key) => String(query.queryKey[0]).startsWith(key)),
    });
  };
}
