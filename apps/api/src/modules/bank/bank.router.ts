import { Elysia } from "elysia";
import type { Auth } from "@/utils/auth-middleware";
import type { BankHandler } from "@/modules/bank/bank.handler";

export const createBankRouter = (auth: Auth, bankHandler: BankHandler) =>
  new Elysia({ prefix: "/banks" }).use(auth).get("/", bankHandler.list);
