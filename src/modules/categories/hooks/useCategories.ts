import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { categoriesApi } from "../api/categories.api";
import type { CategoryInput, CategoryParams } from "../types/categories.types";
export function useCategories(actor: string, params: CategoryParams) {
  return useQuery({
    queryKey: ["categories", actor, params],
    enabled: !!actor,
    queryFn: ({ signal }) => categoriesApi.list(params, signal),
  });
}
export function useAvailableCategories() {
  return useQuery({
    queryKey: ["categories", "available"],
    queryFn: ({ signal }) => categoriesApi.available(signal),
  });
}
export function useCategoryActions() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ["categories"] });
  return {
    save: useMutation({
      mutationFn: ({
        id,
        input,
      }: {
        id: string | null;
        input: CategoryInput;
      }) =>
        id ? categoriesApi.update(id, input) : categoriesApi.create(input),
      onSuccess: invalidate,
    }),
    status: useMutation({
      mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
        categoriesApi.status(id, isActive),
      onSuccess: invalidate,
    }),
  };
}
