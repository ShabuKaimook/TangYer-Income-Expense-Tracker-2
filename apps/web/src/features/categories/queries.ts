import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Category } from "@/utils/categories";
import { refreshMoney } from "@/utils/query";
import { categories as api } from "@/api";

export const useCategories = () => useQuery({ queryKey: ["categories"], queryFn: api.list });

const useRefresh = () => {
  const client = useQueryClient();
  return () => Promise.all([client.invalidateQueries({ queryKey: ["categories"] }), refreshMoney(client)]);
};

/** Creates without an id, updates with one. */
export const useSaveCategory = () => {
  const onSuccess = useRefresh();
  return useMutation({
    mutationFn: ({ id, values }: { id?: string; values: Omit<Category, "id"> }) =>
      id ? api.update(id, values) : api.create(values),
    onSuccess,
  });
};

export const useDeleteCategory = () => {
  const onSuccess = useRefresh();
  return useMutation({ mutationFn: (id: string) => api.remove(id), onSuccess });
};
