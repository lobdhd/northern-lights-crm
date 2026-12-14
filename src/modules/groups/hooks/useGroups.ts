import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { groupsApi } from "../api/groups.api";
import type { GroupParams, GroupInput } from "../types/groups.types";
export function useGroups(userId: string, params: GroupParams) {
  return useQuery({
    queryKey: ["catalog", userId, "groups", params],
    enabled: Boolean(userId),
    queryFn: ({ signal }) => groupsApi.list(params, signal),
  });
}
export function useGroupsActions(userId: string) {
  const client = useQueryClient();
  const invalidate = async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: ["catalog", userId] }),
      client.invalidateQueries({ queryKey: ["registration-options"] }),
      client.invalidateQueries({ queryKey: ["dashboard", userId] }),
    ]);
  };
  const save = useMutation({
    mutationFn: ({ id, input }: { id: string | null; input: GroupInput }) =>
      id ? groupsApi.update(id, input) : groupsApi.create(input),
    onSuccess: invalidate,
  });
  const status = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      groupsApi.setStatus(id, isActive),
    onSuccess: invalidate,
  });
  return { save, status };
}
