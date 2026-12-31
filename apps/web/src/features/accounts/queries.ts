import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Account } from "@/features/accounts/types";
import { refreshMoney } from "@/utils/query";
import { accounts as api, banks } from "@/api";

export const useAccounts = () => useQuery({ queryKey: ["accounts"], queryFn: api.list });

/** It only changes when the API restarts with other settings. */
export const useBanks = () => useQuery({ queryKey: ["banks"], queryFn: banks.list, staleTime: Infinity });

const useRefresh = () => {
  const client = useQueryClient();
  return () => Promise.all([client.invalidateQueries({ queryKey: ["accounts"] }), refreshMoney(client)]);
};

/** Creates without an id, updates with one. */
export const useSaveAccount = () => {
  const onSuccess = useRefresh();
  return useMutation({
    mutationFn: ({ id, values }: { id?: string; values: Omit<Account, "id"> }) =>
      id ? api.update(id, values) : api.create(values),
    onSuccess,
  });
};

export const useDeleteAccount = () => {
  const onSuccess = useRefresh();
  return useMutation({ mutationFn: (id: string) => api.remove(id), onSuccess });
};
