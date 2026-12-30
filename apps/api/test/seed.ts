import type { Database } from "@/db/database";
import { createDefaultCategoriesRepository } from "@/repositories/custom/default-categories.repository";

export const ME = "00000000-0000-4000-8000-000000000001";
/** A second user, to test that nobody reads or changes the data of others. */
export const OTHER = "00000000-0000-4000-8000-000000000002";

/** Two users. Only the first one has categories. */
export const addTestUsers = async (database: Database) => {
  await database.db.insert(database.tables.users).values([
    { id: ME, name: "Dev", email: "dev@example.com" },
    { id: OTHER, name: "Other", email: "other@example.com" },
  ]);
  await createDefaultCategoriesRepository(database).add(ME);
};
