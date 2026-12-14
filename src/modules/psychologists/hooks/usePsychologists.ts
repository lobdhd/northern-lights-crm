import { useQuery } from "@tanstack/react-query";
import { usePeopleList } from "../../../shared/ui/people/usePeople";
import { psychologistsApi } from "../api/psychologists.api";
export const usePsychologists = (id: string) =>
  usePeopleList("psychologists", id, psychologistsApi.list);
export const useAvailablePsychologists = (id: string) =>
  usePeopleList("psychologists-available", id, psychologistsApi.available, {
    search: "",
    page: 1,
    limit: 20,
  });
export const usePsychologist = (actor: string, id: string) =>
  useQuery({
    queryKey: ["psychologists", actor, "detail", id],
    queryFn: ({ signal }) => psychologistsApi.get(id, signal),
    enabled: Boolean(actor && id),
  });
export const useMyPsychologist = (id: string) =>
  useQuery({
    queryKey: ["psychologist-me", id],
    queryFn: ({ signal }) => psychologistsApi.me(signal),
    enabled: Boolean(id),
  });
export const useMyWorkload = (id: string) =>
  useQuery({
    queryKey: ["psychologist-workload", id],
    queryFn: ({ signal }) => psychologistsApi.workload(signal),
    enabled: Boolean(id),
  });
