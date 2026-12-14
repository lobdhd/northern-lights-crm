import { http, publicHttp, type ApiSuccess } from "../../../shared/api/http";
import type { CatalogPage } from "../../../shared/ui/catalog/catalog.types";
import type {
  Category,
  CategoryOption,
  CategoryInput,
  CategoryParams,
} from "../types/categories.types";
export const categoriesApi = {
  async list(params: CategoryParams, signal?: AbortSignal) {
    return (
      await http.get<ApiSuccess<CatalogPage<Category>>>("/categories", {
        params,
        ...(signal ? { signal } : {}),
      })
    ).data.data;
  },
  async available(signal?: AbortSignal) {
    return (
      await publicHttp.get<ApiSuccess<{ items: CategoryOption[] }>>(
        "/categories/available",
        signal ? { signal } : {},
      )
    ).data.data.items;
  },
  async get(id: string, signal?: AbortSignal) {
    return (
      await http.get<ApiSuccess<Category>>(
        `/categories/${id}`,
        signal ? { signal } : {},
      )
    ).data.data;
  },
  async create(input: CategoryInput) {
    return (await http.post<ApiSuccess<Category>>("/categories", input)).data
      .data;
  },
  async update(id: string, input: CategoryInput) {
    return (await http.patch<ApiSuccess<Category>>(`/categories/${id}`, input))
      .data.data;
  },
  async status(id: string, isActive: boolean) {
    return (
      await http.patch<ApiSuccess<Category>>(`/categories/${id}/status`, {
        isActive,
      })
    ).data.data;
  },
};
