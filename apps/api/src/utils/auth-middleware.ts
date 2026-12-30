import { Elysia } from "elysia";
import type { LoginAuth } from "@/modules/auth/auth";
import type { AuthContext } from "@/utils/auth-context";
import { AppError } from "@/utils/errors";

/** Puts who is asking on every request, from the login cookie. Without a login, the answer is 401. */
export const createAuthMiddleware = (findSession: LoginAuth["findSession"]) =>
  new Elysia({ name: "auth" }).derive({ as: "scoped" }, async ({ request, set }) => {
    const session = await findSession(request.headers);
    if (!session) throw new AppError("unauthorized", "Sign in first");
    if (session.cookies.length > 0) set.headers["set-cookie"] = session.cookies;
    const { id, name, email } = session.user;
    const authContext: AuthContext = { userId: id, name, email };
    return { authContext };
  });

export type Auth = ReturnType<typeof createAuthMiddleware>;
