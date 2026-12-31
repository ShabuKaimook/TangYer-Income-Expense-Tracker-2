import { Elysia, t } from "elysia";
import type { Auth } from "@/utils/auth-middleware";
import { imageBody } from "@/utils/schema";
import type { SlipHandler } from "@/modules/slip/slip.handler";
import { transactionBody } from "@/modules/transaction/transaction.schema";

export const createSlipRouter = (auth: Auth, slipHandler: SlipHandler) =>
  new Elysia({ prefix: "/slips" })
    .use(auth)
    .get("/", slipHandler.list, { query: t.Object({ status: t.Literal("needs_review") }) })
    .post("/", slipHandler.upload, { body: imageBody })
    .get("/:id/image", slipHandler.image)
    .post("/:id/confirm", slipHandler.confirm, { body: transactionBody });
