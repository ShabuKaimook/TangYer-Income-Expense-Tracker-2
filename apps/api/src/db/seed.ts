import type { Database } from "@/db/database";
import { openDatabase } from "@/db/open";
import { env } from "@/env";
import { FAKE_USER_ID } from "@/utils/auth-middleware";
import { createDefaultCategoriesRepository } from "@/repositories/custom/default-categories.repository";

/** Safe to run again: it only adds what is missing. */
export const seedDatabase = async (database: Database) => {
  const { users } = database.tables;
  const user = { id: FAKE_USER_ID, name: "Dev", email: "dev@example.com" };
  await database.db.insert(users).values(user).onConflictDoNothing();
  await createDefaultCategoriesRepository(database).add(FAKE_USER_ID);
};

if (import.meta.main) {
  if (env.isProduction) throw new Error("The seed is only for development");
  const database = openDatabase();
  await seedDatabase(database);
  await database.close();
  console.log("Seeded the development user");
}
