import { and, eq, isNotNull } from "drizzle-orm";
import type { Database } from "@/db/database";

export const createMoveCategoryRepository = ({ tables, runAll }: Database) => {
  const { categories, categoryBudgets, payees, transactions } = tables;

  /** Gives everything of a removed category to another one, then deletes its row. All of it happens, or none. */
  const move = async (userId: string, removedId: string, categoryId: string) => {
    await runAll((db) => [
      db
        .update(transactions)
        .set({ categoryId })
        .where(and(eq(transactions.userId, userId), eq(transactions.categoryId, removedId))),
      db
        .update(payees)
        .set({ categoryId })
        .where(and(eq(payees.userId, userId), eq(payees.categoryId, removedId))),
      // Already gone after a remove, unless a budget was saved at the same moment.
      db
        .delete(categoryBudgets)
        .where(and(eq(categoryBudgets.userId, userId), eq(categoryBudgets.categoryId, removedId))),
      db
        .delete(categories)
        .where(and(eq(categories.userId, userId), eq(categories.id, removedId), isNotNull(categories.deletedAt))),
    ]);
  };

  return { move };
};

export type MoveCategoryRepository = ReturnType<typeof createMoveCategoryRepository>;
