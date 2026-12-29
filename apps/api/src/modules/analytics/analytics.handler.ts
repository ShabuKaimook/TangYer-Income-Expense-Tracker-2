import type { AnalyticsPeriod } from "@/constants/analytics";
import type { AnalyticsService } from "@/modules/analytics/analytics.service";

export const createAnalyticsHandler = (analyticsService: AnalyticsService) => {
  const period = ({ query }: { query: { period: AnalyticsPeriod } }) => analyticsService.period(query.period);

  const month = ({ params }: { params: { month: string } }) => analyticsService.month(params.month);

  return { period, month };
};

export type AnalyticsHandler = ReturnType<typeof createAnalyticsHandler>;
