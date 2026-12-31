import type { AnalyticsPeriod } from "@/constants/analytics";
import type { WithAuth } from "@/utils/http";
import type { AnalyticsService } from "@/modules/analytics/analytics.service";

export const createAnalyticsHandler = (analyticsService: AnalyticsService) => {
  const period = ({ authContext, query }: WithAuth & { query: { period: AnalyticsPeriod } }) =>
    analyticsService.period(authContext, query.period);

  const month = ({ authContext, params }: WithAuth & { params: { month: string } }) =>
    analyticsService.month(authContext, params.month);

  return { period, month };
};

export type AnalyticsHandler = ReturnType<typeof createAnalyticsHandler>;
