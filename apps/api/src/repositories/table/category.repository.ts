import { and, asc, eq } from "drizzle-orm";
import type { Database } from "@/db/database";
import { first, one } from "@/db/first";
import type { categories } from "@/db/sqlite/schema";

export type Category = typeof categories.$inferSelect;
export type CategoryInsert = typeof categories.$inferInsert;
export type CategoryUpdate = Pick<CategoryInsert, "name" | "icon" | "color">;

export const createCategoryRepository = ({ db, tables }: Database) => {
  const { categories } = tables;

  const isOwnCategory = (userId: string, id: string) => and(eq(categories.userId, userId), eq(categories.id, id));

  /** In the order they were added, so the default ones come first. */
  const list = (userId: string): Promise<Category[]> =>
    db
      .select()
      .from(categories)
      .where(eq(categories.userId, userId))
      .orderBy(asc(categories.createdAt), asc(categories.id));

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

  return { list, find, create, update };
};

export type CategoryRepository = ReturnType<typeof createCategoryRepository>;
