import type { WithUser } from "@/utils/http";
import type { BudgetService, MonthBudget } from "@/modules/budget/budget.service";

type WithMonth = WithUser & { params: { month: string } };

export const createBudgetHandler = (budgetService: BudgetService) => {
  // Wrapped, because a bare null would be sent as an empty body.
  const get = async ({ userId, params }: WithMonth) => ({ budget: await budgetService.get(userId, params.month) });

  const save = async ({ userId, params, body }: WithMonth & { body: Omit<MonthBudget, "month"> }) => ({
    budget: await budgetService.save(userId, { ...body, month: params.month }),
  });

  return { get, save };
};

export type BudgetHandler = ReturnType<typeof createBudgetHandler>;
