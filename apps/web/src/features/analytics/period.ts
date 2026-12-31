import { ANALYTICS_PERIODS, type AnalyticsPeriod } from "@/constants/analytics";
import type { CategoryKind } from "@/constants/category";
import { dayKey, daysBefore, monthKey, shiftMonth } from "@/utils/date";
import { text } from "@/utils/text";

export const periodOptions = ANALYTICS_PERIODS.map((value) => ({ value, label: text.summaryPage.periods[value] }));

const defaultPeriod: AnalyticsPeriod = "6m";
const defaultType: CategoryKind = "expense";

/** What the URL holds. Defaults and anything invalid are left out. */
export type SummarySearch = { period?: AnalyticsPeriod; type?: CategoryKind };

export const parseSummarySearch = ({ period, type }: Record<string, unknown>): SummarySearch => ({
  ...((period === "7d" || period === "1m" || period === "12m") && { period }),
  ...(type === "income" && { type }),
});

export const readSummarySearch = ({ period = defaultPeriod, type = defaultType }: SummarySearch) => ({ period, type });

const monthCounts = { "1m": 1, "6m": 6, "12m": 12 } as const;

/** First and last day in Bangkok, both included. Months are calendar months, and the newest one ends today. */
export const periodDays = (period: AnalyticsPeriod, now: Date) => ({
  from:
    period === "7d"
      ? daysBefore(now, 6)
      : `${shiftMonth(monthKey(now), 1 - monthCounts[period])}-01`,
  to: dayKey(now),
});

/** Keeps the chosen bar while it is on the chart. Otherwise the newest one that has started. `bars` is oldest first. */
export const visibleBar = (bars: readonly { key: string }[], chosen: string | null, now: Date) =>
  (bars.find(({ key }) => key === chosen) ?? bars.findLast(({ key }) => key <= dayKey(now)))?.key ?? null;
