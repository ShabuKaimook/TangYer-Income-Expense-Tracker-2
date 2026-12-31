import type { WithAuth } from "@/utils/http";
import type { BudgetService, MonthBudget } from "@/modules/budget/budget.service";

type WithMonth = WithAuth & { params: { month: string } };

export const createBudgetHandler = (budgetService: BudgetService) => {
  // Wrapped, because a bare null would be sent as an empty body.
  const get = async ({ authContext, params }: WithMonth) => ({
    budget: await budgetService.get(authContext, params.month),
  });

  const save = async ({ authContext, params, body }: WithMonth & { body: Omit<MonthBudget, "month"> }) => ({
    budget: await budgetService.save(authContext, { ...body, month: params.month }),
  });

  return { get, save };
};

export type BudgetHandler = ReturnType<typeof createBudgetHandler>;
