import type { TransactionType } from "@/constants/transaction";
import { isUniqueError } from "@/db/errors";
import type { AuthContext } from "@/utils/auth-context";
import { AppError, notFound } from "@/utils/errors";
import type { AccountService } from "@/modules/account/account.service";
import type { CategoryService } from "@/modules/category/category.service";
import type { SlipImageService } from "@/modules/slip/slip-image.service";
import { decodeCursor, encodeCursor } from "@/modules/transaction/cursor";
import type { AttachSlipRepository } from "@/repositories/custom/attach-slip.repository";
import type { ConfirmSlipRepository } from "@/repositories/custom/confirm-slip.repository";
import type { TransactionCountRepository } from "@/repositories/custom/transaction-count.repository";
import type { TransactionDayNetRepository } from "@/repositories/custom/transaction-day-net.repository";
import type { TransactionDetailRepository } from "@/repositories/custom/transaction-detail.repository";
import type { TransactionPageRepository } from "@/repositories/custom/transaction-page.repository";
import type { TransactionFilters } from "@/repositories/custom/transaction-query";
import type { TransactionRepository } from "@/repositories/table/transaction.repository";

type TransactionRow = Awaited<ReturnType<TransactionDetailRepository["find"]>>[number];

export type TransactionValues = {
  type: TransactionType;
  amountSatang: number;
  feeSatang?: number;
  categoryId: string | null;
  accountId: string | null;
  name: string;
  note: string | null;
  slipDate: Date;
};

/** The phone's clock can be a little ahead of the server's. */
const CLOCK_SKEW_MS = 5 * 60 * 1000;

type Needs = {
  transactionRepository: TransactionRepository;
  transactionDetailRepository: TransactionDetailRepository;
  transactionPageRepository: TransactionPageRepository;
  transactionCountRepository: TransactionCountRepository;
  transactionDayNetRepository: TransactionDayNetRepository;
  confirmSlipRepository: ConfirmSlipRepository;
  attachSlipRepository: AttachSlipRepository;
  accountService: Pick<AccountService, "requireOwn">;
  categoryService: Pick<CategoryService, "requireOwn" | "replaceRemoved" | "withRemoved">;
  slipImageService: Pick<SlipImageService, "add" | "remove">;
};

export const createTransactionService = ({
  transactionRepository,
  transactionDetailRepository,
  transactionPageRepository,
  transactionCountRepository,
  transactionDayNetRepository,
  confirmSlipRepository,
  attachSlipRepository,
  accountService,
  categoryService,
  slipImageService,
}: Needs) => {
  /** Updates only the loaded transactions that still have a removed category. */
  const replaceRemoved = async (authContext: AuthContext, loaded: TransactionRow[]) => {
    const { userId } = authContext;
    const { rows, changes } = await categoryService.replaceRemoved(authContext, loaded);
    for (const { removed, removedCategoryIds, categoryId } of changes)
      await transactionRepository.replaceCategories(
        userId,
        removed.map(({ id }) => id),
        removedCategoryIds,
        categoryId,
      );
    return rows;
  };

  const get = async (authContext: AuthContext, id: string) => {
    const { userId } = authContext;
    const [transaction] = await replaceRemoved(authContext, await transactionDetailRepository.find(userId, id));
    if (!transaction) throw notFound("Transaction");
    return transaction;
  };

  /**
   * Checks what the user sent, and uses the column names of the table.
   * `keptAccountId` can stay on an edit, even when that account was deleted since.
   */
  const toRow = async (authContext: AuthContext, values: TransactionValues, keptAccountId?: string | null) => {
    const name = values.name.trim();
    if (!name) throw new AppError("invalid", "The name is required");
    if (values.slipDate.getTime() > Date.now() + CLOCK_SKEW_MS)
      throw new AppError("invalid", "The date is in the future");
    if (values.type === "transfer") {
      if (values.categoryId !== null) throw new AppError("invalid", "A transfer has no category");
    } else {
      if (values.categoryId === null) throw new AppError("invalid", "The category is required");
      await categoryService.requireOwn(authContext, values.categoryId, values.type);
    }
    if (values.accountId !== null && values.accountId !== keptAccountId)
      await accountService.requireOwn(authContext, values.accountId);
    const { type, amountSatang, feeSatang, categoryId, accountId, slipDate } = values;
    const memo = values.note?.trim() || null;
    return { type, amountSatang, feeSatang, categoryId, accountId, slipDate, counterparty: name, memo };
  };

  const list = async (
    authContext: AuthContext,
    asked: TransactionFilters,
    cursor: string | undefined,
    limit: number,
  ) => {
    const { userId } = authContext;
    const after = cursor === undefined ? null : decodeCursor(cursor);
    const { categoryIds } = asked;
    const filters = categoryIds?.length
      ? { ...asked, categoryIds: await categoryService.withRemoved(authContext, categoryIds) }
      : asked;
    // One more than asked, to know if there is a next page.
    const [rows, total] = await Promise.all([
      transactionPageRepository.list(userId, filters, after, limit + 1),
      transactionCountRepository.count(userId, filters),
    ]);
    const items = await replaceRemoved(authContext, rows.slice(0, limit));
    const [first, last] = [items[0], items.at(-1)];
    const days =
      first && last ? await transactionDayNetRepository.list(userId, filters, last.slipDate, first.slipDate) : [];
    return {
      items,
      total,
      nextCursor: last && rows.length > limit ? encodeCursor(last) : null,
      dayNets: Object.fromEntries(days.map(({ day, netSatang }) => [day, netSatang])),
    };
  };

  const create = async (authContext: AuthContext, values: TransactionValues, slipId: string | null = null) => {
    const { userId } = authContext;
    const row = { ...(await toRow(authContext, values)), userId };
    if (slipId === null) return get(authContext, (await transactionRepository.create(row)).id);
    const { id } = await confirmSlipRepository.confirm({ ...row, slipId }).catch((error: unknown) => {
      if (isUniqueError(error)) throw new AppError("conflict", "This slip already has a transaction");
      throw error;
    });
    return get(authContext, id);
  };

  /** Adds an image of a slip or receipt, or replaces the one it has. */
  const setImage = async (authContext: AuthContext, id: string, image: Blob) => {
    const { userId } = authContext;
    const { slipId: old } = await get(authContext, id);
    const slipId = await slipImageService.add(authContext, image);
    await attachSlipRepository.attach(userId, id, slipId);
    if (old !== null) await slipImageService.remove(authContext, old);
    return get(authContext, id);
  };

  const update = async (authContext: AuthContext, id: string, values: TransactionValues) => {
    const { userId } = authContext;
    const current = await get(authContext, id);
    await transactionRepository.update(userId, id, await toRow(authContext, values, current.accountId));
    return get(authContext, id);
  };

  /** Its image goes too, so the same slip can be uploaded again later. */
  const remove = async (authContext: AuthContext, id: string) => {
    const { userId } = authContext;
    const removed = await transactionRepository.remove(userId, id);
    if (!removed) throw notFound("Transaction");
    if (removed.slipId !== null) await slipImageService.remove(authContext, removed.slipId);
  };

  return { list, get, create, setImage, update, remove };
};

export type TransactionService = ReturnType<typeof createTransactionService>;
