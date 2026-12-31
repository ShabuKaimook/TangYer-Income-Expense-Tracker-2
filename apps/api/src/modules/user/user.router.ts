import { Elysia } from "elysia";
import type { Auth } from "@/utils/auth-middleware";
import type { UserHandler } from "@/modules/user/user.handler";

export const createUserRouter = (auth: Auth, userHandler: UserHandler) =>
  new Elysia({ prefix: "/me" }).use(auth).get("/", userHandler.me);
