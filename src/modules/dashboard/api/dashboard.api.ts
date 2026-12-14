import { http, type ApiSuccess } from "../../../shared/api/http";
import type { UserRole } from "../../auth/types/auth.types";
import type {
  AdminAnalytics,
  DashboardData,
  PersonalAnalytics,
  PsychologistAnalytics,
} from "../types/dashboard.types";
export async function getDashboard(
  role: UserRole,
  signal: AbortSignal,
): Promise<DashboardData> {
  if (role === "ADMIN") {
    const { data } = await http.get<ApiSuccess<AdminAnalytics>>(
      "/analytics/admin",
      { signal },
    );
    return { role, data: data.data };
  }
  if (role === "PSYCHOLOGIST") {
    const { data } = await http.get<ApiSuccess<PsychologistAnalytics>>(
      "/analytics/psychologist",
      { signal },
    );
    return { role, data: data.data };
  }
  const { data } = await http.get<ApiSuccess<PersonalAnalytics>>(
    "/analytics/me",
    { signal },
  );
  return { role, data: data.data };
}
