import { and, desc, eq, lt, or } from "drizzle-orm";
import type { Database } from "@/db/database";
import { matchesFilters, selectTransactions, type TransactionFilters } from "@/repositories/custom/transaction-query";

/** The place in the list after one row. It still works when that row was edited or deleted. */
export type Position = { slipDate: Date; id: string };

export const createTransactionPageRepository = (database: Database) => {
  const { transactions } = database.tables;

  /** Newest first. */
  const list = (userId: string, filters: TransactionFilters, after: Position | null, limit: number) =>
    selectTransactions(
      database,
      and(
        matchesFilters(database.tables, userId, filters),
        after
          ? or(
              lt(transactions.slipDate, after.slipDate),
              and(eq(transactions.slipDate, after.slipDate), lt(transactions.id, after.id)),
            )
          : undefined,
      ),
    )
      .orderBy(desc(transactions.slipDate), desc(transactions.id))
      .limit(limit);

  return { list };
};

export type TransactionPageRepository = ReturnType<typeof createTransactionPageRepository>;
