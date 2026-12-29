import { and, eq } from "drizzle-orm";
import type { Database, Tables } from "@/db/database";

export type CategoryBudget = Tables["categoryBudgets"]["$inferSelect"];
export type CategoryBudgetInsert = Tables["categoryBudgets"]["$inferInsert"];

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
