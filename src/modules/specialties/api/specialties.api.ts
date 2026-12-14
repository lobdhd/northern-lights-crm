import { http, type ApiSuccess } from "../../../shared/api/http";
import type { CatalogPage } from "../../../shared/ui/catalog/catalog.types";
import type {
  Specialty,
  SpecialtyParams,
  SpecialtyInput,
} from "../types/specialties.types";
export const specialtiesApi = {
  async list(params: SpecialtyParams, signal?: AbortSignal) {
    const { data } = await http.get<ApiSuccess<CatalogPage<Specialty>>>(
      "/specialties",
      { params, ...(signal ? { signal } : {}) },
    );
    return data.data;
  },
  async get(id: string, signal?: AbortSignal) {
    const { data } = await http.get<ApiSuccess<Specialty>>(
      `/specialties/${id}`,
      signal ? { signal } : {},
    );
    return data.data;
  },
  async create(input: SpecialtyInput) {
    const { data } = await http.post<ApiSuccess<Specialty>>(
      "/specialties",
      input,
    );
    return data.data;
  },
  async update(id: string, input: Partial<SpecialtyInput>) {
    const { data } = await http.patch<ApiSuccess<Specialty>>(
      `/specialties/${id}`,
      input,
    );
    return data.data;
  },
  async setStatus(id: string, isActive: boolean) {
    const { data } = await http.patch<ApiSuccess<Specialty>>(
      `/specialties/${id}/status`,
      { isActive },
    );
    return data.data;
  },
};
