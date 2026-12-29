import type { BudgetService, MonthBudget } from "@/modules/budget/budget.service";

type WithMonth = { params: { month: string } };

export const createBudgetHandler = (budgetService: BudgetService) => {
  // Wrapped, because a bare null would be sent as an empty body.
  const get = async ({ params }: WithMonth) => ({ budget: await budgetService.get(params.month) });

  const save = async ({ params, body }: WithMonth & { body: Omit<MonthBudget, "month"> }) => ({
    budget: await budgetService.save({ ...body, month: params.month }),
  });

  return { get, save };
};

export type BudgetHandler = ReturnType<typeof createBudgetHandler>;
