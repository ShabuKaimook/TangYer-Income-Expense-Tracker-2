import { Elysia } from "elysia";
import type { Database } from "@/db/database";
import { AppError, statusOf } from "@/utils/errors";
import { createFakeAuth } from "@/utils/fake-auth";
import type { ImageStorage } from "@/utils/image-storage";
import { createAccountsHandler } from "@/modules/accounts/accounts.handler";
import { createAccountsRouter } from "@/modules/accounts/accounts.router";
import { createAccountsService } from "@/modules/accounts/accounts.service";
import { createAnalyticsHandler } from "@/modules/analytics/analytics.handler";
import { createAnalyticsRouter } from "@/modules/analytics/analytics.router";
import { createAnalyticsService } from "@/modules/analytics/analytics.service";
import { createBudgetsHandler } from "@/modules/budgets/budgets.handler";
import { createBudgetsRouter } from "@/modules/budgets/budgets.router";
import { createBudgetsService } from "@/modules/budgets/budgets.service";
import { createCategoriesHandler } from "@/modules/categories/categories.handler";
import { createCategoriesRouter } from "@/modules/categories/categories.router";
import { createCategoriesService } from "@/modules/categories/categories.service";
import { createPayeesHandler } from "@/modules/payees/payees.handler";
import { createPayeesRouter } from "@/modules/payees/payees.router";
import { createPayeesService } from "@/modules/payees/payees.service";
import { createSlipImages } from "@/modules/slips/slip-images.service";
import { createSlipsHandler } from "@/modules/slips/slips.handler";
import { createSlipsRouter } from "@/modules/slips/slips.router";
import { createSlipsService } from "@/modules/slips/slips.service";
import { createTransactionsHandler } from "@/modules/transactions/transactions.handler";
import { createTransactionsRouter } from "@/modules/transactions/transactions.router";
import { createTransactionsService } from "@/modules/transactions/transactions.service";
import { createUsersHandler } from "@/modules/users/users.handler";
import { createUsersRouter } from "@/modules/users/users.router";
import { createUsersService } from "@/modules/users/users.service";
import { createAttachSlipRepository } from "@/repositories/custom/attach-slip.repository";
import { createCategoryTotalRepository } from "@/repositories/custom/category-total.repository";
import { createConfirmSlipRepository } from "@/repositories/custom/confirm-slip.repository";
import { createDayTotalRepository } from "@/repositories/custom/day-total.repository";
import { createPayeeWithCategoryRepository } from "@/repositories/custom/payee-with-category.repository";
import { createSaveBudgetRepository } from "@/repositories/custom/save-budget.repository";
import { createTransactionCountRepository } from "@/repositories/custom/transaction-count.repository";
import { createTransactionDayNetRepository } from "@/repositories/custom/transaction-day-net.repository";
import { createTransactionDetailRepository } from "@/repositories/custom/transaction-detail.repository";
import { createTransactionPageRepository } from "@/repositories/custom/transaction-page.repository";
import { createAccountRepository } from "@/repositories/table/account.repository";
import { createBudgetRepository } from "@/repositories/table/budget.repository";
import { createCategoryBudgetRepository } from "@/repositories/table/category-budget.repository";
import { createCategoryRepository } from "@/repositories/table/category.repository";
import { createPayeeRepository } from "@/repositories/table/payee.repository";
import { createSlipRepository } from "@/repositories/table/slip.repository";
import { createTransactionRepository } from "@/repositories/table/transaction.repository";
import { createUserRepository } from "@/repositories/table/user.repository";

const errorBody = (code: string, message: string) => ({ error: { code, message } });

/** Builds every module: repository, then service, then handler, then router. */
export const createApp = (database: Database, storage: ImageStorage) => {
  const slipRepository = createSlipRepository(database);

  const users = createUsersService(createUserRepository(database));
  const accounts = createAccountsService(createAccountRepository(database));
  const categories = createCategoriesService(createCategoryRepository(database));
  const images = createSlipImages(slipRepository, storage);
  const transactions = createTransactionsService({
    transactionRepository: createTransactionRepository(database),
    transactionDetailRepository: createTransactionDetailRepository(database),
    transactionPageRepository: createTransactionPageRepository(database),
    transactionCountRepository: createTransactionCountRepository(database),
    transactionDayNetRepository: createTransactionDayNetRepository(database),
    confirmSlipRepository: createConfirmSlipRepository(database),
    attachSlipRepository: createAttachSlipRepository(database),
    accounts,
    categories,
    images,
  });
  const slips = createSlipsService({ slipRepository, images, transactions });
  const budgets = createBudgetsService({
    budgetRepository: createBudgetRepository(database),
    categoryBudgetRepository: createCategoryBudgetRepository(database),
    saveBudgetRepository: createSaveBudgetRepository(database),
    categories,
  });
  const payees = createPayeesService({
    payeeRepository: createPayeeRepository(database),
    payeeWithCategoryRepository: createPayeeWithCategoryRepository(database),
    categories,
  });
  const analytics = createAnalyticsService({
    dayTotalRepository: createDayTotalRepository(database),
    categoryTotalRepository: createCategoryTotalRepository(database),
  });
  const auth = createFakeAuth(users.exists);

  return new Elysia({ prefix: "/api" })
    .onError(({ code, error, status }) => {
      if (error instanceof AppError) return status(statusOf(error.code), errorBody(error.code, error.message));
      if (code === "VALIDATION") return status(422, errorBody("invalid", "The request is not valid"));
      if (code === "PARSE") return status(400, errorBody("invalid", "The request body could not be read"));
      if (code === "NOT_FOUND") return status(404, errorBody("not_found", "Not found"));
      // The message only: request bodies and slip data must never reach the logs.
      console.error(error instanceof Error ? `${error.name}: ${error.message}` : "Unknown error");
      return status(500, errorBody("failed", "Something went wrong"));
    })
    .get("/health", () => ({ ok: true }))
    .use(createUsersRouter(auth, createUsersHandler(users)))
    .use(createAccountsRouter(auth, createAccountsHandler(accounts)))
    .use(createCategoriesRouter(auth, createCategoriesHandler(categories)))
    .use(createTransactionsRouter(auth, createTransactionsHandler(transactions)))
    .use(createBudgetsRouter(auth, createBudgetsHandler(budgets)))
    .use(createAnalyticsRouter(auth, createAnalyticsHandler(analytics)))
    .use(createSlipsRouter(auth, createSlipsHandler(slips)))
    .use(createPayeesRouter(auth, createPayeesHandler(payees)));
};

export type App = ReturnType<typeof createApp>;
