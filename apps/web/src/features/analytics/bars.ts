import type { ChartBar } from "@/components/shared/income-expense-chart";
import type { AnalyticsPeriod } from "@/constants/analytics";
import { formatDayLabel, formatMonth, formatMonthName, formatWeekday, fromDateInputs, weeksOfMonth } from "@/utils/date";

/** Gives a bar its short label and its full name. The key is a day, the first day of a week, or a month. */
export const nameBar = (period: AnalyticsPeriod, bar: Omit<ChartBar, "label" | "name">, now: Date): ChartBar => {
  const { key } = bar;
  if (period === "7d")
    return { ...bar, label: formatWeekday(key), name: formatDayLabel(fromDateInputs(key, "12:00"), now) };
  if (period === "1m") {
    const month = key.slice(0, 7);
    const week = weeksOfMonth(month).find((item) => item.key === key);
    const label = week ? `${week.from}-${week.to}` : key;
    return { ...bar, label, name: `${label} ${formatMonthName(month)}` };
  }
  return { ...bar, label: formatMonthName(key), name: formatMonth(key) };
};
