import { env } from "@/env";
import type { WidgetService } from "@/modules/widget/widget.service";
import type { WithAuth } from "@/utils/http";

/** Tapping a widget opens `appUrl`. */
export const createWidgetHandler = (widgetService: WidgetService) => {
  const month = async ({ authContext }: WithAuth) => ({
    appUrl: env.appUrl,
    ...(await widgetService.month(authContext)),
  });

  const safeToSpend = async ({ authContext }: WithAuth) => ({
    appUrl: env.appUrl,
    ...(await widgetService.safeToSpend(authContext)),
  });

  return { month, safeToSpend };
};

export type WidgetHandler = ReturnType<typeof createWidgetHandler>;
