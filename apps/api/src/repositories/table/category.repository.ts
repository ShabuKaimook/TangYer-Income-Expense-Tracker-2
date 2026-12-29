import { and, asc, eq, isNotNull, isNull } from "drizzle-orm";
import type { CategoryKind } from "@/constants/category";
import type { Database, Tables } from "@/db/database";
import { first, one } from "@/db/first";

export type Category = Tables["categories"]["$inferSelect"];
export type CategoryInsert = Tables["categories"]["$inferInsert"];
export type CategoryUpdate = Pick<CategoryInsert, "name" | "icon" | "color">;

/** Removed categories are left out everywhere, except in `listRemoved`. */
export const createCategoryRepository = ({ db, tables }: Database) => {
  const { categories } = tables;

  const active = (userId: string) => and(eq(categories.userId, userId), isNull(categories.deletedAt));
  const mine = (userId: string, id: string) => and(active(userId), eq(categories.id, id));

  /** In the order they were added, so the default ones come first. */
  const list = (userId: string): Promise<Category[]> =>
    db.select().from(categories).where(active(userId)).orderBy(asc(categories.createdAt), asc(categories.id));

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
        .where(and(active(userId), eq(categories.kind, kind), eq(categories.isDefault, true)))
        .orderBy(asc(categories.createdAt), asc(categories.id))
        .limit(1),
    );

  const find = (userId: string, id: string): Promise<Category | undefined> =>
    first(db.select().from(categories).where(mine(userId, id)));

  const create = async (values: CategoryInsert): Promise<Category> =>
    one(
      await db
        .insert(categories)
        .values({ createdAt: new Date(), ...values })
        .returning(),
    );

  const update = (userId: string, id: string, values: CategoryUpdate): Promise<Category | undefined> =>
    first(db.update(categories).set(values).where(mine(userId, id)).returning());

  /** Only marks it. `moveCategoryRepository` deletes the row later. */
  const remove = (userId: string, id: string): Promise<Category | undefined> =>
    first(
      db
        .update(categories)
        .set({ deletedAt: new Date() })
        .where(and(mine(userId, id), eq(categories.isDefault, false)))
        .returning(),
    );

  return { list, listRemoved, find, findFirstDefault, create, update, remove };
};

export type CategoryRepository = ReturnType<typeof createCategoryRepository>;
