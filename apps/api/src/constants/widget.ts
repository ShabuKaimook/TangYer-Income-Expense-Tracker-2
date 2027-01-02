import { CATEGORY_COLORS } from "@/constants/category";

/** Same keys as `utils/widget-colors.ts` in the web app and `cardColors` in `scriptable/tangyer-widget.js`. */
export const WIDGET_COLORS = [
  ...CATEGORY_COLORS,
  "white",
  "light-pink",
  "light-orange",
  "light-lime",
  "light-green",
  "light-teal",
  "light-blue",
  "light-purple",
] as const;
export type WidgetColor = (typeof WIDGET_COLORS)[number];
