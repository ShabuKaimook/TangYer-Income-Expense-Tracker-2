import { Elysia } from "elysia";
import type { Auth } from "@/utils/auth-middleware";
import { imageBody } from "@/utils/schema";
import type { TransactionHandler } from "@/modules/transaction/transaction.handler";
import { listQuery, transactionBody } from "@/modules/transaction/transaction.schema";

export const createTransactionRouter = (auth: Auth, transactionHandler: TransactionHandler) =>
  new Elysia({ prefix: "/transactions" })
    .use(auth)
    .get("/", transactionHandler.list, { query: listQuery })
    .post("/", transactionHandler.create, { body: transactionBody })
    .get("/:id", transactionHandler.get)
    .patch("/:id", transactionHandler.update, { body: transactionBody })
    .put("/:id/image", transactionHandler.setImage, { body: imageBody })
    .delete("/:id", transactionHandler.remove);
