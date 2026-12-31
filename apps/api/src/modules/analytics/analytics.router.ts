import { Elysia, t } from "elysia";
import { ANALYTICS_PERIODS } from "@/constants/analytics";
import type { Auth } from "@/utils/auth-middleware";
import { month } from "@/utils/schema";
import type { AnalyticsHandler } from "@/modules/analytics/analytics.handler";

export const createAnalyticsRouter = (auth: Auth, analyticsHandler: AnalyticsHandler) =>
  new Elysia({ prefix: "/analytics" })
    .use(auth)
    .get("/", analyticsHandler.period, { query: t.Object({ period: t.UnionEnum(ANALYTICS_PERIODS) }) })
    .get("/months/:month", analyticsHandler.month, { params: t.Object({ month }) });
