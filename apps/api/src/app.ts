import { Elysia } from "elysia";
import type { Database } from "@/db/database";
import { AppError, logError, statusOf } from "@/utils/errors";
import { createAuthMiddleware } from "@/utils/auth-middleware";
import { createPasswordLinkSender } from "@/utils/email";
import type { ImageStorage } from "@/utils/image-storage";
import { createAccountHandler } from "@/modules/account/account.handler";
import { createAccountRouter } from "@/modules/account/account.router";
import { createAccountService } from "@/modules/account/account.service";
import { createAnalyticsHandler } from "@/modules/analytics/analytics.handler";
import { createAnalyticsRouter } from "@/modules/analytics/analytics.router";
import { createAnalyticsService } from "@/modules/analytics/analytics.service";
import { type AuthOptions, createAuth, type LoginAuth } from "@/modules/auth/auth";
import { createAuthRouter } from "@/modules/auth/auth.router";
import { createBankHandler } from "@/modules/bank/bank.handler";
import { createBankRouter } from "@/modules/bank/bank.router";
import { createBudgetHandler } from "@/modules/budget/budget.handler";
import { createBudgetRouter } from "@/modules/budget/budget.router";
import { createBudgetService } from "@/modules/budget/budget.service";
import { createCategoryHandler } from "@/modules/category/category.handler";
import { createCategoryRouter } from "@/modules/category/category.router";
import { createCategoryService } from "@/modules/category/category.service";
import { createPayeeHandler } from "@/modules/payee/payee.handler";
import { createPayeeRouter } from "@/modules/payee/payee.router";
import { createPayeeService } from "@/modules/payee/payee.service";
import { createShortcutHandler } from "@/modules/shortcut/shortcut.handler";
import { createShortcutRouter } from "@/modules/shortcut/shortcut.router";
import { createSlipImageService } from "@/modules/slip/slip-image.service";
import { createSlipHandler } from "@/modules/slip/slip.handler";
import { createSlipRouter } from "@/modules/slip/slip.router";
import { createSlipService } from "@/modules/slip/slip.service";
import { createTokenHandler } from "@/modules/token/token.handler";
import { createTokenRouter } from "@/modules/token/token.router";
import { createTokenService } from "@/modules/token/token.service";
import { createTransactionHandler } from "@/modules/transaction/transaction.handler";
import { createTransactionRouter } from "@/modules/transaction/transaction.router";
import { createTransactionService } from "@/modules/transaction/transaction.service";
import { createUserHandler } from "@/modules/user/user.handler";
import { createUserRouter } from "@/modules/user/user.router";
import { createUserService } from "@/modules/user/user.service";
import { createWidgetHandler } from "@/modules/widget/widget.handler";
import { createWidgetRouter } from "@/modules/widget/widget.router";
import { createWidgetService } from "@/modules/widget/widget.service";
import { createAttachSlipRepository } from "@/repositories/custom/attach-slip.repository";
import { createCategoryTotalRepository } from "@/repositories/custom/category-total.repository";
import { createConfirmSlipRepository } from "@/repositories/custom/confirm-slip.repository";
import { createDayTotalRepository } from "@/repositories/custom/day-total.repository";
import { createDefaultCategoriesRepository } from "@/repositories/custom/default-categories.repository";
import { createPayeeWithCategoryRepository } from "@/repositories/custom/payee-with-category.repository";
import { createRemoveCategoryRepository } from "@/repositories/custom/remove-category.repository";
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
import { createTokenRepository } from "@/repositories/table/token.repository";
import { createTransactionRepository } from "@/repositories/table/transaction.repository";
import { createUserRepository } from "@/repositories/table/user.repository";
import { createTokenMiddleware } from "@/utils/token-middleware";

const errorBody = (code: string, message: string) => ({ error: { code, message } });

/** Only tests change these. */
type LoginOptions = Partial<Pick<AuthOptions, "google" | "sendPasswordLink" | "allowedEmails" | "limitRequests">> & {
  findSession?: LoginAuth["findSession"];
};

/** Builds every module: repository, then service, then handler, then router. */
export const createApp = (
  database: Database,
  imageStorage: ImageStorage,
  { findSession, ...loginOptions }: LoginOptions = {},
) => {
  const slipRepository = createSlipRepository(database);

  const accountService = createAccountService(createAccountRepository(database));
  const categoryService = createCategoryService({
    categoryRepository: createCategoryRepository(database),
    removeCategoryRepository: createRemoveCategoryRepository(database),
  });
  const slipImageService = createSlipImageService(slipRepository, imageStorage);
  const transactionService = createTransactionService({
    transactionRepository: createTransactionRepository(database),
    transactionDetailRepository: createTransactionDetailRepository(database),
    transactionPageRepository: createTransactionPageRepository(database),
    transactionCountRepository: createTransactionCountRepository(database),
    transactionDayNetRepository: createTransactionDayNetRepository(database),
    confirmSlipRepository: createConfirmSlipRepository(database),
    attachSlipRepository: createAttachSlipRepository(database),
    accountService,
    categoryService,
    slipImageService,
  });
  const budgetService = createBudgetService({
    budgetRepository: createBudgetRepository(database),
    categoryBudgetRepository: createCategoryBudgetRepository(database),
    saveBudgetRepository: createSaveBudgetRepository(database),
    categoryService,
  });
  const payeeService = createPayeeService({
    payeeRepository: createPayeeRepository(database),
    payeeWithCategoryRepository: createPayeeWithCategoryRepository(database),
    categoryService,
  });
  const slipService = createSlipService({
    slipRepository,
    slipImageService,
    accountService,
    categoryService,
    payeeService,
    transactionService,
  });
  const analyticsService = createAnalyticsService({
    dayTotalRepository: createDayTotalRepository(database),
    categoryTotalRepository: createCategoryTotalRepository(database),
    categoryService,
  });
  const loginAuth = createAuth({
    database,
    defaultCategoriesRepository: createDefaultCategoriesRepository(database),
    sendPasswordLink: createPasswordLinkSender(),
    ...loginOptions,
  });
  const auth = createAuthMiddleware(findSession ?? loginAuth.findSession);
  const userRepository = createUserRepository(database);
  const userService = createUserService(userRepository);
  const tokenService = createTokenService({
    tokenRepository: createTokenRepository(database),
    userRepository,
    isAllowed: loginAuth.isAllowed,
  });
  const widgetService = createWidgetService({ analyticsService, budgetService, transactionService });

  // The Shortcut is before `onError`, because it answers errors with text instead of JSON.
  return new Elysia({ prefix: "/api" })
    .use(createShortcutRouter(createTokenMiddleware(tokenService, "upload"), createShortcutHandler(slipService)))
    .onError(({ code, error, status }) => {
      if (error instanceof AppError) return status(statusOf(error.code), errorBody(error.code, error.message));
      if (code === "VALIDATION") return status(422, errorBody("invalid", "The request is not valid"));
      if (code === "PARSE") return status(400, errorBody("invalid", "The request body could not be read"));
      if (code === "NOT_FOUND") return status(404, errorBody("not_found", "Not found"));
      logError(error);
      return status(500, errorBody("failed", "Something went wrong"));
    })
    .get("/health", () => ({ ok: true }))
    .use(createAuthRouter(loginAuth))
    .use(createUserRouter(auth, createUserHandler(userService)))
    .use(createAccountRouter(auth, createAccountHandler(accountService)))
    .use(createBankRouter(auth, createBankHandler()))
    .use(createCategoryRouter(auth, createCategoryHandler(categoryService)))
    .use(createTransactionRouter(auth, createTransactionHandler(transactionService)))
    .use(createBudgetRouter(auth, createBudgetHandler(budgetService)))
    .use(createAnalyticsRouter(auth, createAnalyticsHandler(analyticsService)))
    .use(createSlipRouter(auth, createSlipHandler(slipService)))
    .use(createPayeeRouter(auth, createPayeeHandler(payeeService)))
    .use(createTokenRouter(auth, createTokenHandler(tokenService)))
    .use(
      createWidgetRouter(createTokenMiddleware(tokenService, "read"), createWidgetHandler(widgetService, userService)),
    );
};

export type App = ReturnType<typeof createApp>;
