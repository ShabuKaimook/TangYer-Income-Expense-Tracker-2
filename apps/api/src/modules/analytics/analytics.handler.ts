import type { AnalyticsPeriod } from "@/constants/analytics";
import type { WithUser } from "@/utils/http";
import type { AnalyticsService } from "@/modules/analytics/analytics.service";

export const createAnalyticsHandler = (analyticsService: AnalyticsService) => {
  const period = ({ userId, query }: WithUser & { query: { period: AnalyticsPeriod } }) =>
    analyticsService.period(userId, query.period);

  const month = ({ userId, params }: WithUser & { params: { month: string } }) =>
    analyticsService.month(userId, params.month);

  return { period, month };
};

export type AnalyticsHandler = ReturnType<typeof createAnalyticsHandler>;
