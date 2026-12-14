import { http, type ApiSuccess } from "../../../shared/api/http";
import type { CatalogPage } from "../../../shared/ui/catalog/catalog.types";
import type {
  StudentGroup,
  GroupParams,
  GroupInput,
} from "../types/groups.types";
export const groupsApi = {
  async list(params: GroupParams, signal?: AbortSignal) {
    const { data } = await http.get<ApiSuccess<CatalogPage<StudentGroup>>>(
      "/groups",
      { params, ...(signal ? { signal } : {}) },
    );
    return data.data;
  },
  async get(id: string, signal?: AbortSignal) {
    const { data } = await http.get<ApiSuccess<StudentGroup>>(
      `/groups/${id}`,
      signal ? { signal } : {},
    );
    return data.data;
  },
  async create(input: GroupInput) {
    const { data } = await http.post<ApiSuccess<StudentGroup>>(
      "/groups",
      input,
    );
    return data.data;
  },
  async update(id: string, input: Partial<GroupInput>) {
    const { data } = await http.patch<ApiSuccess<StudentGroup>>(
      `/groups/${id}`,
      input,
    );
    return data.data;
  },
  async setStatus(id: string, isActive: boolean) {
    const { data } = await http.patch<ApiSuccess<StudentGroup>>(
      `/groups/${id}/status`,
      { isActive },
    );
    return data.data;
  },
};
