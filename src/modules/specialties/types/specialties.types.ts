import type { CatalogParams } from "../../../shared/ui/catalog/catalog.types";
export interface Specialty {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
  groupCount: number;
  createdAt: string;
  updatedAt: string;
}
export type SpecialtySort = "name" | "code" | "createdAt" | "updatedAt";
export type SpecialtyParams = CatalogParams<SpecialtySort>;
export interface SpecialtyInput {
  code: string;
  name: string;
  description: string | null;
}
