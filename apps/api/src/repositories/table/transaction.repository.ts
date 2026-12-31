import { and, eq, inArray } from "drizzle-orm";
import type { Database } from "@/db/database";
import { first, one } from "@/db/first";
import type { transactions } from "@/db/sqlite/schema";

export type Transaction = typeof transactions.$inferSelect;
export type TransactionInsert = typeof transactions.$inferInsert;
export type TransactionUpdate = Omit<TransactionInsert, "id" | "userId" | "slipId" | "createdAt" | "updatedAt">;

export const createTransactionRepository = ({ db, tables }: Database) => {
  const { transactions } = tables;

  const isOwnTransaction = (userId: string, id: string) =>
    and(eq(transactions.userId, userId), eq(transactions.id, id));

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
        .where(isOwnTransaction(userId, id))
        .returning(),
    );

  /** Only while they still have one of these removed categories, so a newer choice of the user stays. */
  const replaceCategories = (
    userId: string,
    ids: string[],
    removedCategoryIds: string[],
    categoryId: string,
  ): Promise<Transaction[]> =>
    db
      .update(transactions)
      .set({ categoryId })
      .where(
        and(
          eq(transactions.userId, userId),
          inArray(transactions.id, ids),
          inArray(transactions.categoryId, removedCategoryIds),
        ),
      )
      .returning();

  const remove = (userId: string, id: string): Promise<Transaction | undefined> =>
    first(db.delete(transactions).where(isOwnTransaction(userId, id)).returning());

  return { create, update, replaceCategories, remove };
};

export type TransactionRepository = ReturnType<typeof createTransactionRepository>;
