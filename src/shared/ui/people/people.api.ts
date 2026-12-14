import { http, type ApiSuccess } from "../../api/http";
import type { CatalogPage } from "../catalog/catalog.types";
import { cleanParams, type ListParams } from "./people.types";
export async function listPeople<T>(
  path: string,
  params: ListParams,
  signal?: AbortSignal,
): Promise<CatalogPage<T>> {
  return (
    await http.get<ApiSuccess<CatalogPage<T>>>(path, {
      params: cleanParams(params),
      ...(signal ? { signal } : {}),
    })
  ).data.data;
}
export async function getPerson<T>(
  path: string,
  signal?: AbortSignal,
): Promise<T> {
  return (await http.get<ApiSuccess<T>>(path, signal ? { signal } : {})).data
    .data;
}
export async function patchPerson<T>(path: string, input: object): Promise<T> {
  return (await http.patch<ApiSuccess<T>>(path, input)).data.data;
}
export async function postPerson<T>(path: string, input?: object): Promise<T> {
  return (await http.post<ApiSuccess<T>>(path, input ?? {})).data.data;
}
