import { useQuery } from "@tanstack/react-query";
import type { AuthUser } from "../../auth/types/auth.types";
import { getDashboard } from "../api/dashboard.api";
export function useDashboard(user: AuthUser | null) {
  return useQuery({
    queryKey: ["dashboard", user?.id, user?.role],
    enabled: Boolean(user),
    queryFn: ({ signal }) => {
      if (!user) throw new Error("Unauthorized");
      return getDashboard(user.role, signal);
    },
  });
}
