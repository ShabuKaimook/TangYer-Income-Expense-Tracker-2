import { and, gte, lt, sql } from "drizzle-orm";
import type { Database } from "@/db/database";
import { matchesFilters, type TransactionFilters } from "@/repositories/custom/transaction-query";
import { DAY, inBangkok, startInBangkok } from "@/utils/date";

export const createTransactionDayNetRepository = ({ db, tables, dayOf }: Database) => {
  const { transactions } = tables;

  /** Fees are money the user paid, so they always lower the net, also on transfers. */
  const net = sql<number>`sum(case ${transactions.type}
    when 'income' then ${transactions.amountSatang}
    when 'expense' then -${transactions.amountSatang}
    else 0 end - ${transactions.feeSatang})`.mapWith(Number);

  /** Net of each whole day from one row's day to another's, both included. */
  const list = (userId: string, filters: TransactionFilters, from: Date, to: Date) => {
    const day = dayOf(transactions.slipDate);
    return db
      .select({ day, netSatang: net })
      .from(transactions)
      .where(
        and(
          matchesFilters(tables, userId, filters),
          gte(transactions.slipDate, startInBangkok(inBangkok(from).format(DAY))),
          lt(transactions.slipDate, startInBangkok(inBangkok(to).add(1, "day").format(DAY))),
        ),
      )
      .groupBy(day);
  };

  return { list };
};

export type TransactionDayNetRepository = ReturnType<typeof createTransactionDayNetRepository>;
