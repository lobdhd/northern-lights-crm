import { http, type ApiSuccess } from "../../../shared/api/http";
import type { CatalogPage } from "../../../shared/ui/catalog/catalog.types";
import type { AuditFilter, AuditLog } from "../types/audit.types";
export const auditApi = {
  async list(params: AuditFilter, signal: AbortSignal) {
    return (await http.get<ApiSuccess<CatalogPage<AuditLog>>>("/audit", { params, signal })).data.data;
  },
  async get(id: string, signal: AbortSignal) {
    return (await http.get<ApiSuccess<AuditLog>>(`/audit/${id}`, { signal })).data.data;
  },
};
