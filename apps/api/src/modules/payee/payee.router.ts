import { Elysia, t } from "elysia";
import type { Auth } from "@/utils/auth-middleware";
import type { PayeeHandler } from "@/modules/payee/payee.handler";

const body = t.Object({
  name: t.String({ minLength: 1, maxLength: 100 }),
  accountMasked: t.Nullable(t.String({ maxLength: 30 })),
  categoryId: t.String(),
});

export const createPayeeRouter = (auth: Auth, payeeHandler: PayeeHandler) =>
  new Elysia({ prefix: "/payees" })
    .use(auth)
    .get("/", payeeHandler.list)
    .post("/", payeeHandler.create, { body })
    .patch("/:id", payeeHandler.update, { body })
    .delete("/:id", payeeHandler.remove);
