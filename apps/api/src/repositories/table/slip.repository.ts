import { and, asc, eq } from "drizzle-orm";
import type { SlipStatus } from "@/constants/slip";
import type { Database } from "@/db/database";
import { first, one } from "@/db/first";
import type { slips } from "@/db/sqlite/schema";
import type { SlipReading } from "@/modules/slip/slip-reading";

export type Slip = typeof slips.$inferSelect;
export type SlipInsert = typeof slips.$inferInsert;

export const createSlipRepository = ({ db, tables }: Database) => {
  const { slips } = tables;

  const isOwnSlip = (userId: string, id: string) => and(eq(slips.userId, userId), eq(slips.id, id));

  /** Oldest first, so the first one in is the first one fixed. */
  const listByStatus = (userId: string, status: SlipStatus): Promise<Slip[]> =>
    db
      .select()
      .from(slips)
      .where(and(eq(slips.userId, userId), eq(slips.status, status)))
      .orderBy(asc(slips.createdAt), asc(slips.id));

  const find = (userId: string, id: string): Promise<Slip | undefined> =>
    first(db.select().from(slips).where(isOwnSlip(userId, id)));

  const findByHash = (userId: string, imageHash: string): Promise<Slip | undefined> =>
    first(
      db
        .select()
        .from(slips)
        .where(and(eq(slips.userId, userId), eq(slips.imageHash, imageHash))),
    );

  const create = async (values: SlipInsert): Promise<Slip> =>
    one(
      await db
        .insert(slips)
        .values({ createdAt: new Date(), ...values })
        .returning(),
    );

  /** Only while it waits: the user may have confirmed it before the reading was ready. */
  const saveReading = async (userId: string, id: string, reading: SlipReading) => {
    await db
      .update(slips)
      .set({ reading })
      .where(and(isOwnSlip(userId, id), eq(slips.status, "needs_review")));
  };

  const remove = (userId: string, id: string): Promise<Slip | undefined> =>
    first(db.delete(slips).where(isOwnSlip(userId, id)).returning());

  return { listByStatus, find, findByHash, create, saveReading, remove };
};

export type SlipRepository = ReturnType<typeof createSlipRepository>;
