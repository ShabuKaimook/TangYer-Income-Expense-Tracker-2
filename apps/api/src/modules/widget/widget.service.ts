import type { AnalyticsService } from "@/modules/analytics/analytics.service";
import type { BudgetService } from "@/modules/budget/budget.service";
import type { TransactionService } from "@/modules/transaction/transaction.service";
import type { AuthContext } from "@/utils/auth-context";
import { calendar, inBangkok, MONTH } from "@/utils/date";

const LATEST = 3;
const TOP_CATEGORIES = 3;

type Needs = {
  analyticsService: Pick<AnalyticsService, "month">;
  budgetService: Pick<BudgetService, "get">;
  transactionService: Pick<TransactionService, "list">;
};

/** Uses the same services as the web app, so both always show the same numbers. */
export const createWidgetService = (
  { analyticsService, budgetService, transactionService }: Needs,
  now = () => new Date(),
) => {
  const month = async (authContext: AuthContext) => {
    const month = inBangkok(now()).format(MONTH);
    const [totals, budget, latest] = await Promise.all([
      analyticsService.month(authContext, month),
      budgetService.get(authContext, month),
      transactionService.list(authContext, {}, undefined, LATEST),
    ]);
    const { incomeSatang, expenseSatang, netSatang } = totals;
    return {
      month,
      incomeSatang,
      expenseSatang,
      netSatang,
      budgetSatang: budget?.amountSatang ?? null,
      latest: latest.items.map(({ type, name, amountSatang, category }) => ({
        type,
        name,
        amountSatang,
        color: category?.color ?? null,
      })),
    };
  };

  /** What is left of the budget, shared equally between today and the other days of the month. */
  const safeToSpend = async (authContext: AuthContext) => {
    const today = inBangkok(now());
    const month = today.format(MONTH);
    const [totals, budget] = await Promise.all([
      analyticsService.month(authContext, month),
      budgetService.get(authContext, month),
    ]);
    const daysLeft = calendar(month).daysInMonth() - today.date() + 1;
    const budgetSatang = budget?.amountSatang ?? null;
    const leftSatang = budgetSatang === null ? null : budgetSatang - totals.expenseSatang;
    const budgets = new Map(budget?.categories.map(({ categoryId, amountSatang }) => [categoryId, amountSatang]));
    return {
      month,
      daysLeft,
      budgetSatang,
      leftSatang,
      dailySatang: leftSatang === null ? null : Math.floor(Math.max(0, leftSatang) / daysLeft),
      topCategories: totals.categories
        .filter(({ category }) => category.kind === "expense")
        .slice(0, TOP_CATEGORIES)
        .map(({ category: { id, name, color }, amountSatang }) => ({
          name,
          color,
          amountSatang,
          budgetSatang: budgets.get(id) ?? null,
        })),
    };
  };

  return { month, safeToSpend };
};

export type WidgetService = ReturnType<typeof createWidgetService>;
