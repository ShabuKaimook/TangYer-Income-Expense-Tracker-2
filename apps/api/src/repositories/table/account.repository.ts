import { and, asc, eq, isNull } from "drizzle-orm";
import type { Database } from "@/db/database";
import { first, one } from "@/db/first";
import type { accounts } from "@/db/sqlite/schema";

export type Account = typeof accounts.$inferSelect;
export type AccountInsert = typeof accounts.$inferInsert;
export type AccountUpdate = Pick<AccountInsert, "bank" | "accountMasked" | "accountName">;

/** Deleted accounts are left out everywhere. */
export const createAccountRepository = ({ db, tables }: Database) => {
  const { accounts } = tables;

  const isOwnAccount = (userId: string, id: string) =>
    and(eq(accounts.userId, userId), eq(accounts.id, id), isNull(accounts.deletedAt));

  const list = (userId: string): Promise<Account[]> =>
    db
      .select()
      .from(accounts)
      .where(and(eq(accounts.userId, userId), isNull(accounts.deletedAt)))
      .orderBy(asc(accounts.createdAt), asc(accounts.id));

  const find = (userId: string, id: string): Promise<Account | undefined> =>
    first(db.select().from(accounts).where(isOwnAccount(userId, id)));

  const create = async (values: AccountInsert): Promise<Account> =>
    one(
      await db
        .insert(accounts)
        .values({ createdAt: new Date(), ...values })
        .returning(),
    );

  const update = (userId: string, id: string, values: AccountUpdate): Promise<Account | undefined> =>
    first(db.update(accounts).set(values).where(isOwnAccount(userId, id)).returning());

  const remove = (userId: string, id: string): Promise<Account | undefined> =>
    first(db.update(accounts).set({ deletedAt: new Date() }).where(isOwnAccount(userId, id)).returning());

  return { list, find, create, update, remove };
};

export type AccountRepository = ReturnType<typeof createAccountRepository>;
