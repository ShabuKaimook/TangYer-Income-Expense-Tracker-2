import { and, eq, inArray } from "drizzle-orm";
import type { Database } from "@/db/database";
import { first, one } from "@/db/first";
import type { payees } from "@/db/sqlite/schema";

export type Payee = typeof payees.$inferSelect;
export type PayeeInsert = typeof payees.$inferInsert;
export type PayeeUpdate = Pick<PayeeInsert, "name" | "accountMasked" | "categoryId" | "kind">;

export const createPayeeRepository = ({ db, tables }: Database) => {
  const { payees } = tables;

  const isOwnPayee = (userId: string, id: string) => and(eq(payees.userId, userId), eq(payees.id, id));

  const find = (userId: string, id: string): Promise<Payee | undefined> =>
    first(db.select().from(payees).where(isOwnPayee(userId, id)));

  const create = async (values: PayeeInsert): Promise<Payee> =>
    one(
      await db
        .insert(payees)
        .values({ createdAt: new Date(), ...values })
        .returning(),
    );

  const update = (userId: string, id: string, values: PayeeUpdate): Promise<Payee | undefined> =>
    first(db.update(payees).set(values).where(isOwnPayee(userId, id)).returning());

  /** Only while they still have one of these removed categories, so a newer choice of the user stays. */
  const replaceCategories = (
    userId: string,
    ids: string[],
    removedCategoryIds: string[],
    categoryId: string,
  ): Promise<Payee[]> =>
    db
      .update(payees)
      .set({ categoryId })
      .where(and(eq(payees.userId, userId), inArray(payees.id, ids), inArray(payees.categoryId, removedCategoryIds)))
      .returning();

  const remove = (userId: string, id: string): Promise<Payee | undefined> =>
    first(db.delete(payees).where(isOwnPayee(userId, id)).returning());

  return { find, create, update, replaceCategories, remove };
};

export type PayeeRepository = ReturnType<typeof createPayeeRepository>;
