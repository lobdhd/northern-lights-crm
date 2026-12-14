import type { Person } from "../../../shared/ui/people/people.types";
export interface Student {
  userId: string;
  groupId: string;
  membershipVerified: boolean;
  membershipVerifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
  user: Person;
  group: {
    id: string;
    code: string;
    admissionYear: number | null;
    graduationYear: number | null;
    isActive: boolean;
    archivedAt: string | null;
    specialty: { id: string; code: string; name: string; isActive: boolean };
  };
}
