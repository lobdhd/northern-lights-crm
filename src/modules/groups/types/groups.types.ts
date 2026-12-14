import type { CatalogParams } from "../../../shared/ui/catalog/catalog.types";
export interface StudentGroup {
  id: string;
  code: string;
  specialtyId: string;
  specialty: { id: string; code: string; name: string; isActive: boolean };
  admissionYear: number | null;
  graduationYear: number | null;
  isActive: boolean;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  studentCount: number;
  registrationAvailable: boolean;
}
export type GroupSort =
  "code" | "admissionYear" | "graduationYear" | "createdAt" | "updatedAt";
export type GroupParams = CatalogParams<GroupSort> & {
  specialtyId?: string;
  admissionYear?: number;
  graduationYear?: number;
};
export interface GroupInput {
  code: string;
  specialtyId: string;
  admissionYear: number | null;
  graduationYear: number | null;
}
