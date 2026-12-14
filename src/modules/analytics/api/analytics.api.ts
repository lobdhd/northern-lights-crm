import { http, type ApiSuccess } from "../../../shared/api/http";
import type { AdminAnalytics, PsychologistAnalytics } from "../../dashboard/types/dashboard.types";
export type ExtendedAnalytics = AdminAnalytics & {
  tickets: AdminAnalytics["tickets"] & {
    byAnonymity: {
      key: string;
      count: number;
    }[] | null;
    anonymousSharePercent: number | null;
  };
};
export const analyticsApi = {
  async admin(month: string, signal: AbortSignal) {
    return (await http.get<ApiSuccess<ExtendedAnalytics>>("/analytics/admin", { params: { month }, signal })).data.data;
  },
  async psychologist(signal: AbortSignal) {
    return (await http.get<ApiSuccess<PsychologistAnalytics>>("/analytics/psychologist", { signal })).data.data;
  },
};
