import { and, eq } from "drizzle-orm";
import type { Database } from "@/db/database";
import type { TransactionInsert } from "@/repositories/table/transaction.repository";

export const createConfirmSlipRepository = ({ tables, runAll }: Database) => {
  const { slips, transactions } = tables;

  /**
   * Adds the transaction of a slip and marks the slip done, so a failure never leaves it in review.
   * What the AI read is no longer needed, so the names and numbers on the slip are not kept.
   */
  const confirm = async (values: TransactionInsert & { slipId: string }) => {
    const id = crypto.randomUUID();
    const now = new Date();
    await runAll((db) => [
      db.insert(transactions).values({ ...values, id, createdAt: now, updatedAt: now }),
      db
        .update(slips)
        .set({ status: "done", reading: null })
        .where(and(eq(slips.userId, values.userId), eq(slips.id, values.slipId))),
    ]);
    return { id };
  };

  return { confirm };
};

export type ConfirmSlipRepository = ReturnType<typeof createConfirmSlipRepository>;
