import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { user as api } from "@/api";

export const userQuery = queryOptions({ queryKey: ["user"], queryFn: api.get });
export const useUser = () => useQuery(userQuery);

export const useUpdatePassword = () =>
  useMutation({ mutationFn: ({ current, next }: { current: string; next: string }) => api.updatePassword(current, next) });

const WIDGET_COLOR_KEY = ["widgetColor"];

export const useWidgetColor = () => useQuery({ queryKey: WIDGET_COLOR_KEY, queryFn: api.widgetColor });

export const useSetWidgetColor = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: api.setWidgetColor,
    onSuccess: (_, color) => client.setQueryData(WIDGET_COLOR_KEY, color),
  });
};
