import { env } from "@/env";
import type { UserService } from "@/modules/user/user.service";
import type { WidgetService } from "@/modules/widget/widget.service";
import type { AuthContext } from "@/utils/auth-context";
import type { WithAuth } from "@/utils/http";

export const createWidgetHandler = (widgetService: WidgetService, userService: Pick<UserService, "widgetColor">) => {
  /** Tapping a widget opens `appUrl`. */
  const lookOf = async (authContext: AuthContext) => ({
    appUrl: env.appUrl,
    cardColor: await userService.widgetColor(authContext),
  });

  const month = async ({ authContext }: WithAuth) => {
    const [look, numbers] = await Promise.all([lookOf(authContext), widgetService.month(authContext)]);
    return { ...look, ...numbers };
  };

  const safeToSpend = async ({ authContext }: WithAuth) => {
    const [look, numbers] = await Promise.all([lookOf(authContext), widgetService.safeToSpend(authContext)]);
    return { ...look, ...numbers };
  };

  return { month, safeToSpend };
};

export type WidgetHandler = ReturnType<typeof createWidgetHandler>;
