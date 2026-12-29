import { Elysia, t } from "elysia";
import { ANALYTICS_PERIODS } from "@/constants/analytics";
import type { Auth } from "@/utils/fake-auth";
import { month } from "@/utils/schema";
import type { AnalyticsHandler } from "@/modules/analytics/analytics.handler";

export const createAnalyticsRouter = (auth: Auth, handler: AnalyticsHandler) =>
  new Elysia({ prefix: "/analytics" })
    .use(auth)
    .get("/", handler.period, { query: t.Object({ period: t.UnionEnum(ANALYTICS_PERIODS) }) })
    .get("/months/:month", handler.month, { params: t.Object({ month }) });
