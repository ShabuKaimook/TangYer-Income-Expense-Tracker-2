import { Elysia, t } from "elysia";
import type { Auth } from "@/utils/auth-middleware";
import { month, satang } from "@/utils/schema";
import type { BudgetHandler } from "@/modules/budget/budget.handler";

const params = t.Object({ month });
const body = t.Object({
  amountSatang: satang({ minimum: 1 }),
  categories: t.Array(t.Object({ categoryId: t.String(), amountSatang: satang({ minimum: 0 }) }), { maxItems: 200 }),
});

export const createBudgetRouter = (auth: Auth, budgetHandler: BudgetHandler) =>
  new Elysia({ prefix: "/budgets" })
    .use(auth)
    .get("/:month", budgetHandler.get, { params })
    .put("/:month", budgetHandler.save, { params, body });
