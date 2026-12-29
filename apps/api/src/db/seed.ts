import { eq } from "drizzle-orm";
import type { Database } from "@/db/database";
import { openDatabase } from "@/db/open";
import { env } from "@/env";
import { FAKE_USER_ID } from "@/utils/fake-auth";
import { DEFAULT_CATEGORIES } from "@/constants/category";

/** Safe to run again: it only adds what is missing. */
export const seedDatabase = async ({ db, tables }: Database) => {
  const { categories, users } = tables;
  await db.insert(users).values({ id: FAKE_USER_ID, name: "Dev", email: "dev@example.com" }).onConflictDoNothing();
  if ((await db.$count(categories, eq(categories.userId, FAKE_USER_ID))) > 0) return;
  // One millisecond apart and all in the past, so they stay in this order and before anything added later.
  const start = Date.now() - DEFAULT_CATEGORIES.length;
  await db.insert(categories).values(
    DEFAULT_CATEGORIES.map((category, index) => ({
      ...category,
      isDefault: true,
      userId: FAKE_USER_ID,
      createdAt: new Date(start + index),
    })),
  );
};

if (import.meta.main) {
  if (env.isProduction) throw new Error("The seed is only for development");
  const database = openDatabase();
  await seedDatabase(database);
  await database.close();
  console.log("Seeded the development user");
}
