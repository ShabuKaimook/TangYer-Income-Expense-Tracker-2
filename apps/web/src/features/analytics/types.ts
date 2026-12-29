import type { AnalyticsPeriod } from "@/constants/analytics";
import type { ChartBar } from "@/components/shared/income-expense-chart";
import type { Category } from "@/utils/categories";

type Totals = {
  incomeSatang: number;
  expenseSatang: number;
  netSatang: number;
  /** Highest first, income and expense together. Categories with no transactions are left out. */
  categories: { category: Category; amountSatang: number }[];
};

export type MonthTotals = Totals & { month: string };
/** `bars` is oldest first: days for 7d, weeks for 1m, months for 6m and 12m. The last weeks can be in the future. */
export type PeriodTotals = Totals & { period: AnalyticsPeriod; bars: ChartBar[] };
