import type { CatalogParams } from "../../../shared/ui/catalog/catalog.types";
export const priorityLabels = {
  LOW: "Низкий",
  NORMAL: "Обычный",
  HIGH: "Высокий",
  CRITICAL: "Критический",
} as const;
export type Priority = keyof typeof priorityLabels;
export type CategoryOption = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  sortOrder: number;
};
export type Category = CategoryOption & {
  defaultPriority: Priority;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};
export type CategoryInput = {
  code: string;
  name: string;
  description: string | null;
  defaultPriority: Priority;
  sortOrder: number;
};
export type CategorySort =
  "sortOrder" | "name" | "code" | "createdAt" | "updatedAt";
export type CategoryParams = CatalogParams<CategorySort> & {
  defaultPriority?: Priority | undefined;
};
