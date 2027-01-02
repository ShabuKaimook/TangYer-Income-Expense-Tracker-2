import { Elysia, t } from "elysia";
import { WIDGET_COLORS } from "@/constants/widget";
import type { Auth } from "@/utils/auth-middleware";
import type { UserHandler } from "@/modules/user/user.handler";

const body = t.Object({ color: t.UnionEnum(WIDGET_COLORS) });

export const createUserRouter = (auth: Auth, userHandler: UserHandler) =>
  new Elysia({ prefix: "/me" })
    .use(auth)
    .get("/", userHandler.me)
    .get("/widget-color", userHandler.widgetColor)
    .put("/widget-color", userHandler.setWidgetColor, { body });
