import type { Database } from "@/db/database";
import { matchesFilters, type TransactionFilters } from "@/repositories/custom/transaction-query";

export const createTransactionCountRepository = ({ db, tables }: Database) => {
  const count = (userId: string, filters: TransactionFilters) =>
    db.$count(tables.transactions, matchesFilters(tables, userId, filters));

  return { count };
};

export type TransactionCountRepository = ReturnType<typeof createTransactionCountRepository>;
