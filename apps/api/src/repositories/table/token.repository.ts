import { and, asc, eq } from "drizzle-orm";
import type { Database } from "@/db/database";
import { first, one } from "@/db/first";
import type { apiTokens } from "@/db/sqlite/schema";

export type Token = typeof apiTokens.$inferSelect;
export type TokenInsert = typeof apiTokens.$inferInsert;

export const createTokenRepository = ({ db, tables }: Database) => {
  const { apiTokens } = tables;

  const list = (userId: string): Promise<Token[]> =>
    db
      .select()
      .from(apiTokens)
      .where(eq(apiTokens.userId, userId))
      .orderBy(asc(apiTokens.createdAt), asc(apiTokens.id));

  /** The only search without a user: the token itself says whose it is. */
  const findByHash = (tokenHash: string): Promise<Token | undefined> =>
    first(db.select().from(apiTokens).where(eq(apiTokens.tokenHash, tokenHash)));

  const create = async (values: TokenInsert): Promise<Token> =>
    one(
      await db
        .insert(apiTokens)
        .values({ createdAt: new Date(), ...values })
        .returning(),
    );

  const setLastUsed = async (userId: string, id: string, lastUsedAt: Date) => {
    await db
      .update(apiTokens)
      .set({ lastUsedAt })
      .where(and(eq(apiTokens.userId, userId), eq(apiTokens.id, id)));
  };

  const remove = (userId: string, id: string): Promise<Token | undefined> =>
    first(
      db
        .delete(apiTokens)
        .where(and(eq(apiTokens.userId, userId), eq(apiTokens.id, id)))
        .returning(),
    );

  return { list, findByHash, create, setLastUsed, remove };
};

export type TokenRepository = ReturnType<typeof createTokenRepository>;
