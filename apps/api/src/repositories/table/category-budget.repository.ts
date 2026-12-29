import { and, eq } from "drizzle-orm";
import type { Database } from "@/db/database";
import type { categoryBudgets } from "@/db/sqlite/schema";

export type CategoryBudget = typeof categoryBudgets.$inferSelect;
export type CategoryBudgetInsert = typeof categoryBudgets.$inferInsert;

export const createCategoryBudgetRepository = ({ db, tables }: Database) => {
  const { categoryBudgets } = tables;

  const listByMonth = (userId: string, month: string): Promise<CategoryBudget[]> =>
    db
      .select()
      .from(categoryBudgets)
      .where(and(eq(categoryBudgets.userId, userId), eq(categoryBudgets.month, month)));

  return { listByMonth };
};

export type CategoryBudgetRepository = ReturnType<typeof createCategoryBudgetRepository>;
