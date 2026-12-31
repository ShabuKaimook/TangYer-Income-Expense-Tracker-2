import { and, eq } from "drizzle-orm";
import type { Database } from "@/db/database";
import { selectTransactions } from "@/repositories/custom/transaction-query";

export const createTransactionDetailRepository = (database: Database) => {
  const { transactions } = database.tables;

  /** One row, or none. */
  const find = (userId: string, id: string) =>
    selectTransactions(database, and(eq(transactions.userId, userId), eq(transactions.id, id)));

  return { find };
};

export type TransactionDetailRepository = ReturnType<typeof createTransactionDetailRepository>;
