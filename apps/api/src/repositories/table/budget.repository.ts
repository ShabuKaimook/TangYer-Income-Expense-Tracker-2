import { and, desc, eq, lte } from "drizzle-orm";
import type { Database } from "@/db/database";
import { first } from "@/db/first";
import type { budgets } from "@/db/sqlite/schema";

export type Budget = typeof budgets.$inferSelect;
export type BudgetInsert = typeof budgets.$inferInsert;

export const createBudgetRepository = ({ db, tables }: Database) => {
  const { budgets } = tables;

  /** The budget of this month, or the latest earlier one. */
  const findInUse = (userId: string, month: string): Promise<Budget | undefined> =>
    first(
      db
        .select()
        .from(budgets)
        .where(and(eq(budgets.userId, userId), lte(budgets.month, month)))
        .orderBy(desc(budgets.month))
        .limit(1),
    );

  return { findInUse };
};

export type BudgetRepository = ReturnType<typeof createBudgetRepository>;
