import { Elysia } from "elysia";
import { env } from "@/env";
import type { LoginAuth } from "@/modules/auth/auth";
import type { User } from "@/repositories/table/user.repository";
import type { AuthContext } from "@/utils/auth-context";
import { AppError } from "@/utils/errors";

export const FAKE_USER_ID = "00000000-0000-4000-8000-000000000001";

type Needs = { findSession: LoginAuth["findSession"]; findUser: (id: string) => Promise<User | undefined> };

/** Puts who is asking on every request, from the login cookie. */
export const createAuthMiddleware = ({ findSession, findUser }: Needs) => {
  /**
   * TEMPORARY, until the web app has a login page. On your own computer, someone who is not signed in is
   * the development user, or the one in the `x-user-id` header.
   */
  const findDevelopmentUser = (headers: Record<string, string | undefined>) =>
    env.isDevelopment ? findUser(headers["x-user-id"] ?? FAKE_USER_ID) : undefined;

  return new Elysia({ name: "auth" }).derive({ as: "scoped" }, async ({ headers, request, set }) => {
    const session = await findSession(request.headers);
    if (session?.cookies.length) set.headers["set-cookie"] = session.cookies;
    const user = session?.user ?? (await findDevelopmentUser(headers));
    if (!user) throw new AppError("unauthorized", "Sign in first");
    const authContext: AuthContext = { userId: user.id, name: user.name, email: user.email };
    return { authContext };
  });
};

export type Auth = ReturnType<typeof createAuthMiddleware>;
