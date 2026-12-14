export interface CountRow {
  key: string;
  count: number;
}
export interface CountSummary {
  total: number;
  byStatus: CountRow[];
}
export interface PersonalAnalytics {
  tickets: CountSummary;
  appointments: CountSummary;
  asOf: string;
}
export interface PsychologistAnalytics {
  activeTickets: CountSummary;
  assignments: { total: number; byOutcome: CountRow[] };
  consultations: CountSummary & { upcoming: number };
  asOf: string;
}
export interface AdminAnalytics {
  period: { month: string; from: string; to: string };
  privacyThreshold: number;
  tickets: {
    total: number | null;
    byStatus: CountRow[] | null;
    byCategory: { key: string; name: string; count: number }[] | null;
    averageFirstResponseHours: number | null;
    averageResolutionHours: number | null;
  };
  consultations: { total: number | null; byStatus: CountRow[] | null };
  asOf: string;
}
export type DashboardData =
  | { role: "STUDENT"; data: PersonalAnalytics }
  | { role: "PSYCHOLOGIST"; data: PsychologistAnalytics }
  | { role: "ADMIN"; data: AdminAnalytics };
