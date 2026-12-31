import { asc, eq } from "drizzle-orm";
import type { Database } from "@/db/database";
import { categoryColumns } from "@/repositories/custom/category-columns";

export const createPayeeWithCategoryRepository = ({ db, tables }: Database) => {
  const { categories, payees } = tables;

  const list = (userId: string) =>
    db
      .select({
        id: payees.id,
        name: payees.name,
        accountMasked: payees.accountMasked,
        category: categoryColumns(tables),
        categoryDeletedAt: categories.deletedAt,
      })
      .from(payees)
      .innerJoin(categories, eq(categories.id, payees.categoryId))
      .where(eq(payees.userId, userId))
      .orderBy(asc(payees.name), asc(payees.id));

  return { list };
};

export type PayeeWithCategoryRepository = ReturnType<typeof createPayeeWithCategoryRepository>;
