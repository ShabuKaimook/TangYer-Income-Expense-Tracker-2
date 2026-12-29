import { useQuery } from "@tanstack/react-query";
import type { AnalyticsPeriod } from "@/constants/analytics";
import { analytics as api } from "@/mock/server";

export const useMonthTotals = (month: string) =>
  useQuery({ queryKey: ["analytics", "month", month], queryFn: () => api.month(month) });

export const usePeriodTotals = (period: AnalyticsPeriod) =>
  useQuery({ queryKey: ["analytics", "period", period], queryFn: () => api.period(period) });
