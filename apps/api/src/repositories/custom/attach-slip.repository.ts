import { and, eq } from "drizzle-orm";
import type { Database } from "@/db/database";

export const createAttachSlipRepository = ({ tables, runAll }: Database) => {
  const { slips, transactions } = tables;

  /** Gives a transaction its image and marks that slip done. */
  const attach = async (userId: string, transactionId: string, slipId: string) => {
    await runAll((db) => [
      db
        .update(transactions)
        .set({ slipId, updatedAt: new Date() })
        .where(and(eq(transactions.userId, userId), eq(transactions.id, transactionId))),
      db
        .update(slips)
        .set({ status: "done" })
        .where(and(eq(slips.userId, userId), eq(slips.id, slipId))),
    ]);
  };

  return { attach };
};

export type AttachSlipRepository = ReturnType<typeof createAttachSlipRepository>;
