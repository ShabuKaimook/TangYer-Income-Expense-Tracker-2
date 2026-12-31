import { Elysia, t } from "elysia";
import type { Auth } from "@/utils/auth-middleware";
import type { AccountHandler } from "@/modules/account/account.handler";

const body = t.Object({
  bank: t.String({ minLength: 1, maxLength: 20 }),
  accountMasked: t.String({ minLength: 1, maxLength: 30 }),
  accountName: t.String({ minLength: 1, maxLength: 60 }),
});

export const createAccountRouter = (auth: Auth, accountHandler: AccountHandler) =>
  new Elysia({ prefix: "/accounts" })
    .use(auth)
    .get("/", accountHandler.list)
    .post("/", accountHandler.create, { body })
    .patch("/:id", accountHandler.update, { body })
    .delete("/:id", accountHandler.remove);
