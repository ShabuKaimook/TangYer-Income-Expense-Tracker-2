import { eq } from "drizzle-orm";
import { DEFAULT_CATEGORIES } from "@/constants/category";
import type { Database } from "@/db/database";

export const createDefaultCategoriesRepository = ({ db, tables }: Database) => {
  const { categories } = tables;

  /** Gives a user their own copy. Safe to run again: it does nothing when they already have categories. */
  const add = async (userId: string) => {
    if ((await db.$count(categories, eq(categories.userId, userId))) > 0) return;
    // One millisecond apart and all in the past, so they stay in this order and before anything added later.
    const start = Date.now() - DEFAULT_CATEGORIES.length;
    await db
      .insert(categories)
      .values(
        DEFAULT_CATEGORIES.map((category, index) => ({
          ...category,
          isDefault: true,
          userId,
          createdAt: new Date(start + index),
        })),
      )
      .onConflictDoNothing();
  };

  return { add };
};

export type DefaultCategoriesRepository = ReturnType<typeof createDefaultCategoriesRepository>;
