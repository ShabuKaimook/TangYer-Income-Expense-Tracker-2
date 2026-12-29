import { and, eq } from "drizzle-orm";
import type { Database } from "@/db/database";

export const createRemoveCategoryRepository = ({ tables, runAll }: Database) => {
  const { categories, categoryBudgets } = tables;

  /**
   * Marks the category and deletes its few budget limits. The month's total budget stays.
   * Its transactions and payees wait for `moveCategoryRepository`.
   */
  const remove = async (userId: string, id: string) => {
    await runAll((db) => [
      db
        .update(categories)
        .set({ deletedAt: new Date() })
        .where(and(eq(categories.userId, userId), eq(categories.id, id), eq(categories.isDefault, false))),
      db.delete(categoryBudgets).where(and(eq(categoryBudgets.userId, userId), eq(categoryBudgets.categoryId, id))),
    ]);
  };

  return { remove };
};

export type RemoveCategoryRepository = ReturnType<typeof createRemoveCategoryRepository>;
