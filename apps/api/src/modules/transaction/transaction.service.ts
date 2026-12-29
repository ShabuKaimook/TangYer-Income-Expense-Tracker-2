import type { TransactionType } from "@/constants/transaction";
import { isUniqueError } from "@/db/errors";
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
  categoryService: Pick<CategoryService, "requireOwn">;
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
  const get = async (userId: string, id: string) => {
    const transaction = await transactionDetailRepository.find(userId, id);
    if (!transaction) throw notFound("Transaction");
    return transaction;
  };

  /**
   * Checks what the user sent, and uses the column names of the table.
   * `keptAccountId` can stay on an edit, even when that account was deleted since.
   */
  const toRow = async (userId: string, values: TransactionValues, keptAccountId?: string | null) => {
    const name = values.name.trim();
    if (!name) throw new AppError("invalid", "The name is required");
    if (values.slipDate.getTime() > Date.now() + CLOCK_SKEW_MS)
      throw new AppError("invalid", "The date is in the future");
    if (values.type === "transfer") {
      if (values.categoryId !== null) throw new AppError("invalid", "A transfer has no category");
    } else {
      if (values.categoryId === null) throw new AppError("invalid", "The category is required");
      await categoryService.requireOwn(userId, values.categoryId, values.type);
    }
    if (values.accountId !== null && values.accountId !== keptAccountId)
      await accountService.requireOwn(userId, values.accountId);
    const { type, amountSatang, feeSatang, categoryId, accountId, slipDate } = values;
    const memo = values.note?.trim() || null;
    return { type, amountSatang, feeSatang, categoryId, accountId, slipDate, counterparty: name, memo };
  };

  const list = async (userId: string, filters: TransactionFilters, cursor: string | undefined, limit: number) => {
    const after = cursor === undefined ? null : decodeCursor(cursor);
    // One more than asked, to know if there is a next page.
    const [rows, total] = await Promise.all([
      transactionPageRepository.list(userId, filters, after, limit + 1),
      transactionCountRepository.count(userId, filters),
    ]);
    const items = rows.slice(0, limit);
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

  const create = async (userId: string, values: TransactionValues, slipId: string | null = null) => {
    const row = { ...(await toRow(userId, values)), userId };
    if (slipId === null) return get(userId, (await transactionRepository.create(row)).id);
    const { id } = await confirmSlipRepository.confirm({ ...row, slipId }).catch((error: unknown) => {
      if (isUniqueError(error)) throw new AppError("conflict", "This slip already has a transaction");
      throw error;
    });
    return get(userId, id);
  };

  /** Adds an image of a slip or receipt, or replaces the one it has. */
  const setImage = async (userId: string, id: string, image: Blob) => {
    const { slipId: old } = await get(userId, id);
    const slipId = await slipImageService.add(userId, image);
    await attachSlipRepository.attach(userId, id, slipId);
    if (old !== null) await slipImageService.remove(userId, old);
    return get(userId, id);
  };

  const update = async (userId: string, id: string, values: TransactionValues) => {
    const current = await get(userId, id);
    await transactionRepository.update(userId, id, await toRow(userId, values, current.accountId));
    return get(userId, id);
  };

  /** Its image goes too, so the same slip can be uploaded again later. */
  const remove = async (userId: string, id: string) => {
    const removed = await transactionRepository.remove(userId, id);
    if (!removed) throw notFound("Transaction");
    if (removed.slipId !== null) await slipImageService.remove(userId, removed.slipId);
  };

  return { list, get, create, setImage, update, remove };
};

export type TransactionService = ReturnType<typeof createTransactionService>;
