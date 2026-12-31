import { and, eq, gte, inArray, lt, lte, type SQL } from "drizzle-orm";
import type { Database, Tables } from "@/db/database";
import { categoryColumns } from "@/repositories/custom/category-columns";
import { calendar, DAY, startInBangkok } from "@/utils/date";

export type TransactionFilters = {
  /** `2026-12` */
  month?: string;
  categoryIds?: string[];
  /** Compare the amount without its sign. */
  minSatang?: number;
  maxSatang?: number;
};

/** Which transactions a list, its count and its day nets are about. */
export const matchesFilters = (
  { transactions }: Tables,
  userId: string,
  { month, categoryIds, minSatang, maxSatang }: TransactionFilters,
) =>
  and(
    eq(transactions.userId, userId),
    month === undefined ? undefined : gte(transactions.slipDate, startInBangkok(month)),
    month === undefined
      ? undefined
      : lt(transactions.slipDate, startInBangkok(calendar(month).add(1, "month").format(DAY))),
    categoryIds?.length ? inArray(transactions.categoryId, categoryIds) : undefined,
    minSatang === undefined ? undefined : gte(transactions.amountSatang, minSatang),
    maxSatang === undefined ? undefined : lte(transactions.amountSatang, maxSatang),
  );

/** A transaction with its category and bank. */
export const selectTransactions = ({ db, tables }: Database, where: SQL | undefined) => {
  const { accounts, categories, transactions } = tables;
  return db
    .select({
      id: transactions.id,
      type: transactions.type,
      amountSatang: transactions.amountSatang,
      feeSatang: transactions.feeSatang,
      category: categoryColumns(tables),
      categoryDeletedAt: categories.deletedAt,
      accountId: transactions.accountId,
      bank: accounts.bank,
      name: transactions.counterparty,
      note: transactions.memo,
      slipDate: transactions.slipDate,
      slipId: transactions.slipId,
      createdAt: transactions.createdAt,
    })
    .from(transactions)
    .leftJoin(categories, eq(categories.id, transactions.categoryId))
    .leftJoin(accounts, eq(accounts.id, transactions.accountId))
    .where(where);
};
