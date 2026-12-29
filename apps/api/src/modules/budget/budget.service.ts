import type { AuthContext } from "@/utils/auth-context";
import { AppError } from "@/utils/errors";
import type { CategoryService } from "@/modules/category/category.service";
import type { SaveBudgetRepository } from "@/repositories/custom/save-budget.repository";
import type { BudgetRepository } from "@/repositories/table/budget.repository";
import type { CategoryBudgetRepository } from "@/repositories/table/category-budget.repository";

export type MonthBudget = {
  /** `2026-12`. The month it was set in. */
  month: string;
  amountSatang: number;
  categories: { categoryId: string; amountSatang: number }[];
};

type Needs = {
  budgetRepository: BudgetRepository;
  categoryBudgetRepository: CategoryBudgetRepository;
  saveBudgetRepository: SaveBudgetRepository;
  categoryService: Pick<CategoryService, "list" | "moveRemoved">;
};

export const createBudgetService = ({
  budgetRepository,
  categoryBudgetRepository,
  saveBudgetRepository,
  categoryService,
}: Needs) => {
  /** null when no budget was ever set. */
  const get = async (authContext: AuthContext, month: string): Promise<MonthBudget | null> => {
    const { userId } = authContext;
    await categoryService.moveRemoved(authContext);
    const budget = await budgetRepository.findInUse(userId, month);
    if (!budget) return null;
    const rows = await categoryBudgetRepository.listByMonth(userId, budget.month);
    return {
      month: budget.month,
      amountSatang: budget.amountSatang,
      categories: rows.map(({ categoryId, amountSatang }) => ({ categoryId, amountSatang })),
    };
  };

  const save = async (authContext: AuthContext, budget: MonthBudget): Promise<MonthBudget> => {
    const { userId } = authContext;
    // 0 is the same as no budget for that category.
    const assigned = budget.categories.filter(({ amountSatang }) => amountSatang > 0);
    if (assigned.reduce((sum, { amountSatang }) => sum + amountSatang, 0) > budget.amountSatang)
      throw new AppError("invalid", "The categories add up to more than the month's budget");
    if (new Set(assigned.map(({ categoryId }) => categoryId)).size !== assigned.length)
      throw new AppError("invalid", "A category can be used once");
    const own = new Set(
      (await categoryService.list(authContext)).filter(({ kind }) => kind === "expense").map(({ id }) => id),
    );
    if (!assigned.every(({ categoryId }) => own.has(categoryId)))
      throw new AppError("invalid", "Unknown expense category");
    const { month, amountSatang } = budget;
    await saveBudgetRepository.save({ userId, month, amountSatang }, assigned);
    return { ...budget, categories: assigned };
  };

  return { get, save };
};

export type BudgetService = ReturnType<typeof createBudgetService>;
