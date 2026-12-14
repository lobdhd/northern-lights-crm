import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { specialtiesApi } from "../api/specialties.api";
import type {
  SpecialtyParams,
  SpecialtyInput,
} from "../types/specialties.types";
export function useSpecialties(userId: string, params: SpecialtyParams) {
  return useQuery({
    queryKey: ["catalog", userId, "specialties", params],
    enabled: Boolean(userId),
    queryFn: ({ signal }) => specialtiesApi.list(params, signal),
  });
}
export function useSpecialtiesActions(userId: string) {
  const client = useQueryClient();
  const invalidate = async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: ["catalog", userId] }),
      client.invalidateQueries({ queryKey: ["registration-options"] }),
      client.invalidateQueries({ queryKey: ["dashboard", userId] }),
    ]);
  };
  const save = useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string | null;
      input: SpecialtyInput;
    }) =>
      id ? specialtiesApi.update(id, input) : specialtiesApi.create(input),
    onSuccess: invalidate,
  });
  const status = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      specialtiesApi.setStatus(id, isActive),
    onSuccess: invalidate,
  });
  return { save, status };
}
export function useSpecialtyOptions(userId: string) {
  return useQuery({
    queryKey: ["catalog", userId, "specialty-options"],
    enabled: Boolean(userId),
    queryFn: async ({ signal }) => {
      const params = {
        search: "",
        status: "all",
        page: 1,
        limit: 100,
        sortBy: "name",
        sortOrder: "asc",
      } as const;
      const first = await specialtiesApi.list(params, signal);
      const items = [...first.items];
      for (let page = 2; page <= first.pagination.totalPages; page++) {
        signal.throwIfAborted();
        items.push(
          ...(await specialtiesApi.list({ ...params, page }, signal)).items,
        );
      }
      return Array.from(new Map(items.map((item) => [item.id, item])).values());
    },
  });
}
