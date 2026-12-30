import type { AnalyticsPeriod } from "@/constants/analytics";
import type { AuthContext } from "@/utils/auth-context";
import { calendar, DAY, inBangkok, MONTH, weekStarts } from "@/utils/date";
import type { CategoryService } from "@/modules/category/category.service";
import type { ShownCategory } from "@/repositories/custom/category-columns";
import type { CategoryTotalRepository } from "@/repositories/custom/category-total.repository";
import type { DayRange } from "@/repositories/custom/day-range";
import type { DayTotalRepository } from "@/repositories/custom/day-total.repository";

const monthCounts = { "1m": 1, "6m": 6, "12m": 12 } as const;

/** Where each bar starts, oldest first: days, weeks or months. */
const barStarts = (period: AnalyticsPeriod, now: Date) => {
  const today = inBangkok(now);
  if (period === "7d") return Array.from({ length: 7 }, (_, index) => today.add(index - 6, "day").format(DAY));
  if (period === "1m") return weekStarts(today.format(MONTH));
  const count = monthCounts[period];
  const month = calendar(today.format(MONTH));
  return Array.from({ length: count }, (_, index) => month.add(index + 1 - count, "month").format(DAY));
};

/** The first day of the next month. */
const afterMonth = (month: string) => calendar(month).add(1, "month").format(DAY);

const sum = <Key extends string>(rows: Record<Key, number>[], key: Key) =>
  rows.reduce((total, row) => total + row[key], 0);

type CategoryAmount = { category: ShownCategory; amountSatang: number };

/** One row for each category, highest first. A removed one counts in its default category. */
const addSameCategories = (rows: CategoryAmount[]) => {
  const byId = new Map<string, CategoryAmount>();
  for (const { category, amountSatang } of rows)
    byId.set(category.id, { category, amountSatang: amountSatang + (byId.get(category.id)?.amountSatang ?? 0) });
  return [...byId.values()].sort((a, b) => b.amountSatang - a.amountSatang);
};

type Needs = {
  dayTotalRepository: DayTotalRepository;
  categoryTotalRepository: CategoryTotalRepository;
  categoryService: Pick<CategoryService, "replaceRemoved">;
};

export const createAnalyticsService = (
  { dayTotalRepository, categoryTotalRepository, categoryService }: Needs,
  now = () => new Date(),
) => {
  const load = async (authContext: AuthContext, range: DayRange) => {
    const { userId } = authContext;
    const [days, categoryRows] = await Promise.all([
      dayTotalRepository.list(userId, range),
      categoryTotalRepository.list(userId, range),
    ]);
    // Only shown this way: the summary changes no transaction.
    const { rows } = await categoryService.replaceRemoved(authContext, categoryRows);
    const categories = addSameCategories(rows);
    const incomeSatang = sum(days, "incomeSatang");
    const expenseSatang = sum(days, "expenseSatang");
    const inCategories = sum(
      categories.filter(({ category }) => category.kind === "expense"),
      "amountSatang",
    );
    return {
      days,
      totals: {
        incomeSatang,
        expenseSatang,
        netSatang: incomeSatang - expenseSatang,
        /** Fees on transfers and income. They belong to no expense category. */
        otherFeesSatang: expenseSatang - inCategories,
        categories,
      },
    };
  };

  const month = async (authContext: AuthContext, month: string) => {
    const { totals } = await load(authContext, { from: `${month}-01`, to: afterMonth(month) });
    return { month, ...totals };
  };

  const period = async (authContext: AuthContext, period: AnalyticsPeriod) => {
    const today = now();
    const starts = barStarts(period, today);
    const end =
      period === "7d" ? inBangkok(today).add(1, "day").format(DAY) : afterMonth(inBangkok(today).format(MONTH));
    const { days, totals } = await load(authContext, { from: starts[0] ?? end, to: end });
    const bars = starts.map((start, index) => {
      const next = starts[index + 1] ?? end;
      const inside = days.filter(({ day }) => day >= start && day < next);
      return {
        key: period === "6m" || period === "12m" ? start.slice(0, 7) : start,
        incomeSatang: sum(inside, "incomeSatang"),
        expenseSatang: sum(inside, "expenseSatang"),
      };
    });
    return { period, ...totals, bars };
  };

  return { month, period };
};

export type AnalyticsService = ReturnType<typeof createAnalyticsService>;
