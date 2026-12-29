import { and, desc, eq, lte } from "drizzle-orm";
import type { Database, Tables } from "@/db/database";
import { first } from "@/db/first";

export type Budget = Tables["budgets"]["$inferSelect"];
export type BudgetInsert = Tables["budgets"]["$inferInsert"];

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
