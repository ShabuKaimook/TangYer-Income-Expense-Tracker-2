import { queryOptions, useMutation, useQuery } from "@tanstack/react-query";
import { user as api } from "@/api";

export const userQuery = queryOptions({ queryKey: ["user"], queryFn: api.get });
export const useUser = () => useQuery(userQuery);

export const useUpdatePassword = () =>
  useMutation({ mutationFn: ({ current, next }: { current: string; next: string }) => api.updatePassword(current, next) });
