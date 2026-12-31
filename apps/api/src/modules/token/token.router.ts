import { Elysia, t } from "elysia";
import type { TokenHandler } from "@/modules/token/token.handler";
import type { Auth } from "@/utils/auth-middleware";

const body = t.Object({
  name: t.String({ minLength: 1, maxLength: 60 }),
  // Not `UnionEnum`: that would quietly pick the first one when it is missing.
  scope: t.Union([t.Literal("upload"), t.Literal("read")]),
});

/** Only for someone who is signed in. A token can never make or remove tokens. */
export const createTokenRouter = (auth: Auth, tokenHandler: TokenHandler) =>
  new Elysia({ prefix: "/tokens" })
    .use(auth)
    .get("/", tokenHandler.list)
    .post("/", tokenHandler.create, { body })
    .delete("/:id", tokenHandler.remove);
