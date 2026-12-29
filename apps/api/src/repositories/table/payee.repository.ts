import { and, eq } from "drizzle-orm";
import type { Database, Tables } from "@/db/database";
import { first, one } from "@/db/first";

export type Payee = Tables["payees"]["$inferSelect"];
export type PayeeInsert = Tables["payees"]["$inferInsert"];
export type PayeeUpdate = Pick<PayeeInsert, "name" | "accountMasked" | "categoryId" | "kind">;

export const createPayeeRepository = ({ db, tables }: Database) => {
  const { payees } = tables;

  const mine = (userId: string, id: string) => and(eq(payees.userId, userId), eq(payees.id, id));

  const find = (userId: string, id: string): Promise<Payee | undefined> =>
    first(db.select().from(payees).where(mine(userId, id)));

  const create = async (values: PayeeInsert): Promise<Payee> =>
    one(
      await db
        .insert(payees)
        .values({ createdAt: new Date(), ...values })
        .returning(),
    );

  const update = (userId: string, id: string, values: PayeeUpdate): Promise<Payee | undefined> =>
    first(db.update(payees).set(values).where(mine(userId, id)).returning());

  const remove = (userId: string, id: string): Promise<Payee | undefined> =>
    first(db.delete(payees).where(mine(userId, id)).returning());

  return { find, create, update, remove };
};

export type PayeeRepository = ReturnType<typeof createPayeeRepository>;
