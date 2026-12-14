import { useQuery } from "@tanstack/react-query";
import { usePeopleList } from "../../../shared/ui/people/usePeople";
import { usersApi } from "../api/users.api";
export const useUsers = (userId: string) =>
  usePeopleList("users", userId, usersApi.list);
export const useUser = (userId: string, id: string) =>
  useQuery({
    queryKey: ["users", userId, "detail", id],
    queryFn: ({ signal }) => usersApi.get(id, signal),
    enabled: Boolean(userId && id),
  });
