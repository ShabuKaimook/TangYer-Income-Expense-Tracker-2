import { and, eq } from "drizzle-orm";
import type { Database, Tables } from "@/db/database";
import { first, one } from "@/db/first";

export type Transaction = Tables["transactions"]["$inferSelect"];
export type TransactionInsert = Tables["transactions"]["$inferInsert"];
export type TransactionUpdate = Omit<TransactionInsert, "id" | "userId" | "slipId" | "createdAt" | "updatedAt">;

export const createTransactionRepository = ({ db, tables }: Database) => {
  const { transactions } = tables;

  const mine = (userId: string, id: string) => and(eq(transactions.userId, userId), eq(transactions.id, id));

  const create = async (values: TransactionInsert): Promise<Transaction> => {
    const now = new Date();
    return one(
      await db
        .insert(transactions)
        .values({ createdAt: now, updatedAt: now, ...values })
        .returning(),
    );
  };

  const update = (userId: string, id: string, values: TransactionUpdate): Promise<Transaction | undefined> =>
    first(
      db
        .update(transactions)
        .set({ ...values, updatedAt: new Date() })
        .where(mine(userId, id))
        .returning(),
    );

  const remove = (userId: string, id: string): Promise<Transaction | undefined> =>
    first(db.delete(transactions).where(mine(userId, id)).returning());

  return { create, update, remove };
};

export type TransactionRepository = ReturnType<typeof createTransactionRepository>;
