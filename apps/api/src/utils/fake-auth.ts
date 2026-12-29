import { Elysia } from "elysia";
import { env } from "@/env";
import type { User } from "@/repositories/table/user.repository";
import type { AuthContext } from "@/utils/auth-context";
import { AppError } from "@/utils/errors";

export const FAKE_USER_ID = "00000000-0000-4000-8000-000000000001";

/**
 * TEMPORARY. Everyone is the development user, or the one named in the `x-user-id` header.
 * Real sessions and tokens replace this file. Everything else only reads `authContext`, so nothing else has to change.
 */
export const createFakeAuth = (findUser: (id: string) => Promise<User | undefined>) => {
  if (env.isProduction) throw new Error("Fake auth must never run in production");
  return new Elysia({ name: "auth" }).derive({ as: "scoped" }, async ({ headers }) => {
    const user = await findUser(headers["x-user-id"] ?? FAKE_USER_ID);
    if (!user) throw new AppError("unauthorized", "Unknown user. Run `bun run db:seed` first.");
    const authContext: AuthContext = { userId: user.id, name: user.name, email: user.email };
    return { authContext };
  });
};

export type Auth = ReturnType<typeof createFakeAuth>;
