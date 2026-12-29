import { desc, eq, sql } from "drizzle-orm";
import type { Database } from "@/db/database";
import { categoryColumns } from "@/repositories/custom/category-columns";
import { type DayRange, inDayRange } from "@/repositories/custom/day-range";

export const createCategoryTotalRepository = ({ db, tables }: Database) => {
  const { categories, transactions } = tables;
  const { type, amountSatang, feeSatang } = transactions;

  const amount = sql<number>`sum(${amountSatang} + case ${type} when 'expense' then ${feeSatang} else 0 end)`.mapWith(
    Number,
  );

  /** Highest first, income and expense together. */
  const list = (userId: string, range: DayRange) =>
    db
      .select({ category: categoryColumns(tables), categoryDeletedAt: categories.deletedAt, amountSatang: amount })
      .from(transactions)
      .innerJoin(categories, eq(categories.id, transactions.categoryId))
      .where(inDayRange(tables, userId, range))
      .groupBy(categories.id)
      .orderBy(desc(amount), categories.id);

  return { list };
};

export type CategoryTotalRepository = ReturnType<typeof createCategoryTotalRepository>;
