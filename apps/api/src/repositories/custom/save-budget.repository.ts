import { and, eq } from "drizzle-orm";
import type { Database } from "@/db/database";
import type { BudgetInsert } from "@/repositories/table/budget.repository";
import type { CategoryBudgetInsert } from "@/repositories/table/category-budget.repository";

export const createSaveBudgetRepository = ({ tables, runAll }: Database) => {
  const { budgets, categoryBudgets } = tables;

  /** Replaces the whole month at once, so a failure never leaves half a budget. */
  const save = async (
    budget: BudgetInsert,
    categories: Pick<CategoryBudgetInsert, "categoryId" | "amountSatang">[],
  ) => {
    const { userId, month, amountSatang } = budget;
    const rows = categories.map((category) => ({ ...category, userId, month }));
    await runAll((db) => [
      db
        .insert(budgets)
        .values(budget)
        .onConflictDoUpdate({ target: [budgets.userId, budgets.month], set: { amountSatang } }),
      db.delete(categoryBudgets).where(and(eq(categoryBudgets.userId, userId), eq(categoryBudgets.month, month))),
      ...(rows.length > 0 ? [db.insert(categoryBudgets).values(rows)] : []),
    ]);
  };

  return { save };
};

export type SaveBudgetRepository = ReturnType<typeof createSaveBudgetRepository>;
