import { and, eq, gte, lt } from "drizzle-orm";
import type { Tables } from "@/db/database";
import { startInBangkok } from "@/utils/date";

/** `from` is included, `to` is not. Both are Bangkok days. */
export type DayRange = { from: string; to: string };

export const inDayRange = ({ transactions }: Tables, userId: string, { from, to }: DayRange) =>
  and(
    eq(transactions.userId, userId),
    gte(transactions.slipDate, startInBangkok(from)),
    lt(transactions.slipDate, startInBangkok(to)),
  );
