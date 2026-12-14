import { useQuery } from "@tanstack/react-query";
import { usePeopleList } from "../../../shared/ui/people/usePeople";
import { studentsApi } from "../api/students.api";
export const useStudents = (id: string) =>
  usePeopleList("students", id, studentsApi.list);
export const useStudent = (actor: string, id: string) =>
  useQuery({
    queryKey: ["students", actor, "detail", id],
    queryFn: ({ signal }) => studentsApi.get(id, signal),
    enabled: Boolean(actor && id),
  });
export const useMyStudent = (id: string) =>
  useQuery({
    queryKey: ["student-me", id],
    queryFn: ({ signal }) => studentsApi.me(signal),
    enabled: Boolean(id),
  });
