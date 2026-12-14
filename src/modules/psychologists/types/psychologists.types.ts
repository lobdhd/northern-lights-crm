import type {
  Person,
  PersonName,
} from "../../../shared/ui/people/people.types";
export interface DirectoryPsychologist {
  userId: string;
  jobTitle: string | null;
  bio: string | null;
  office: string | null;
  user: PersonName;
}
export interface Availability {
  isAcceptingTickets: boolean;
  isAcceptingAppointments: boolean;
}
export interface Psychologist extends DirectoryPsychologist, Availability {
  user: Person & { mfaEnabled: boolean };
  createdAt: string;
  updatedAt: string;
}
export interface ProfileInput {
  jobTitle: string | null;
  office: string | null;
  bio: string | null;
}
export interface Workload extends Availability {
  tickets: {
    active: number;
    inProgress: number;
    waitingForUser: number;
    completedAssignments: number;
    releasedAssignments: number;
  };
  appointments: {
    upcoming: number;
    pending: number;
    confirmed: number;
    completed: number;
  };
  asOf: string;
}
