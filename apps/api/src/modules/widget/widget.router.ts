import { Elysia } from "elysia";
import type { WidgetHandler } from "@/modules/widget/widget.handler";
import type { TokenAuth } from "@/utils/token-middleware";

export const createWidgetRouter = (readToken: TokenAuth, widgetHandler: WidgetHandler) =>
  new Elysia({ prefix: "/widgets" })
    .use(readToken)
    .get("/month", widgetHandler.month)
    .get("/safe-to-spend", widgetHandler.safeToSpend);
