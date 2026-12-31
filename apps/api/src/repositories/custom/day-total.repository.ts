import { sql } from "drizzle-orm";
import type { Database } from "@/db/database";
import { type DayRange, inDayRange } from "@/repositories/custom/day-range";

export const createDayTotalRepository = ({ db, tables, dayOf }: Database) => {
  const { transactions } = tables;
  const { type, amountSatang, feeSatang } = transactions;

  const income = sql<number>`sum(case ${type} when 'income' then ${amountSatang} else 0 end)`.mapWith(Number);

  /** Fees are money the user paid, also on transfers and on income. */
  const expense = sql<number>`sum(case ${type} when 'expense' then ${amountSatang} else 0 end + ${feeSatang})`.mapWith(
    Number,
  );

  /** Days without transactions are left out. */
  const list = (userId: string, range: DayRange) => {
    const day = dayOf(transactions.slipDate);
    return db
      .select({ day, incomeSatang: income, expenseSatang: expense })
      .from(transactions)
      .where(inDayRange(tables, userId, range))
      .groupBy(day);
  };

  return { list };
};

export type DayTotalRepository = ReturnType<typeof createDayTotalRepository>;
