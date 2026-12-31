import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { refreshMoney } from "@/utils/query";
import type { Slip } from "@/features/slips/types";
import type { TransactionInput } from "@/utils/transactions";
import { slips as api } from "@/api";

/** Oldest first. Its length is the number on the "needs review" badge. */
export const useSlipsToReview = () => useQuery({ queryKey: ["slips", "needs_review"], queryFn: api.needsReview });

export const useUploadSlip = () => {
  const client = useQueryClient();
  return useMutation({ mutationFn: (file: File) => api.upload(file), onSuccess: () => refreshMoney(client) });
};

export const useConfirmSlip = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: TransactionInput }) => api.confirm(id, input),
    onSuccess: (_, { id }) => {
      // Gone at once, so a confirmed slip never comes back if refreshing the list fails.
      client.setQueryData<Slip[]>(["slips", "needs_review"], (slips) => slips?.filter((slip) => slip.id !== id));
      return refreshMoney(client);
    },
  });
};
