import { eq } from "drizzle-orm";
import type { Database } from "@/db/database";
import { first } from "@/db/first";
import type { users } from "@/db/sqlite/schema";

export type User = typeof users.$inferSelect;

export const createUserRepository = ({ db, tables }: Database) => {
  const { users } = tables;

  const find = (id: string): Promise<User | undefined> => first(db.select().from(users).where(eq(users.id, id)));

  const setWidgetColor = async (id: string, widgetColor: string) => {
    await db.update(users).set({ widgetColor }).where(eq(users.id, id));
  };

  return { find, setWidgetColor };
};

export type UserRepository = ReturnType<typeof createUserRepository>;
