import { and, asc, eq, isNotNull, isNull } from "drizzle-orm";
import type { CategoryKind } from "@/constants/category";
import type { Database } from "@/db/database";
import { first, one } from "@/db/first";
import type { categories } from "@/db/sqlite/schema";

export type Category = typeof categories.$inferSelect;
export type CategoryInsert = typeof categories.$inferInsert;
export type CategoryUpdate = Pick<CategoryInsert, "name" | "icon" | "color">;

/** Removed categories are left out everywhere, except in `listRemoved`. */
export const createCategoryRepository = ({ db, tables }: Database) => {
  const { categories } = tables;

  const isActive = (userId: string) => and(eq(categories.userId, userId), isNull(categories.deletedAt));
  const isOwnCategory = (userId: string, id: string) => and(isActive(userId), eq(categories.id, id));

  /** In the order they were added, so the default ones come first. */
  const list = (userId: string): Promise<Category[]> =>
    db.select().from(categories).where(isActive(userId)).orderBy(asc(categories.createdAt), asc(categories.id));

  const listRemoved = (userId: string): Promise<Category[]> =>
    db
      .select()
      .from(categories)
      .where(and(eq(categories.userId, userId), isNotNull(categories.deletedAt)));

  /** Where transactions go when their own category is removed. */
  const findFirstDefault = (userId: string, kind: CategoryKind): Promise<Category | undefined> =>
    first(
      db
        .select()
        .from(categories)
        .where(and(isActive(userId), eq(categories.kind, kind), eq(categories.isDefault, true)))
        .orderBy(asc(categories.createdAt), asc(categories.id))
        .limit(1),
    );

  const find = (userId: string, id: string): Promise<Category | undefined> =>
    first(db.select().from(categories).where(isOwnCategory(userId, id)));

  const create = async (values: CategoryInsert): Promise<Category> =>
    one(
      await db
        .insert(categories)
        .values({ createdAt: new Date(), ...values })
        .returning(),
    );

  const update = (userId: string, id: string, values: CategoryUpdate): Promise<Category | undefined> =>
    first(db.update(categories).set(values).where(isOwnCategory(userId, id)).returning());

  /** Only marks it. `moveCategoryRepository` deletes the row later. */
  const remove = (userId: string, id: string): Promise<Category | undefined> =>
    first(
      db
        .update(categories)
        .set({ deletedAt: new Date() })
        .where(and(isOwnCategory(userId, id), eq(categories.isDefault, false)))
        .returning(),
    );

  return { list, listRemoved, find, findFirstDefault, create, update, remove };
};

export type CategoryRepository = ReturnType<typeof createCategoryRepository>;
