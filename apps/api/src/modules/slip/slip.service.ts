import { env } from "@/env";
import type { AuthContext } from "@/utils/auth-context";
import { AppError, notFound } from "@/utils/errors";
import { imageTypeOf } from "@/utils/image-type";
import type { AccountService } from "@/modules/account/account.service";
import type { CategoryService } from "@/modules/category/category.service";
import { readSlipWithAi } from "@/modules/slip/read-slip-with-ai";
import { createDraft } from "@/modules/slip/slip-draft";
import type { SlipImageService } from "@/modules/slip/slip-image.service";
import type { TransactionService, TransactionValues } from "@/modules/transaction/transaction.service";
import type { SlipRepository } from "@/repositories/table/slip.repository";

type Needs = {
  slipRepository: SlipRepository;
  slipImageService: SlipImageService;
  accountService: Pick<AccountService, "list">;
  categoryService: Pick<CategoryService, "list">;
  transactionService: Pick<TransactionService, "create">;
};

export const createSlipService = ({
  slipRepository,
  slipImageService,
  accountService,
  categoryService,
  transactionService,
}: Needs) => {
  const listToReview = async (authContext: AuthContext) => {
    const { userId } = authContext;
    const [slips, accounts] = await Promise.all([
      slipRepository.listByStatus(userId, "needs_review"),
      accountService.list(authContext),
    ]);
    return slips.map(({ id, createdAt, reading }) => ({ id, createdAt, ...createDraft(reading, accounts) }));
  };

  /** A slip that cannot be read is not an error. It waits for the user, with nothing filled in. */
  const readSlip = async (authContext: AuthContext, image: Blob) => {
    const bytes = await image.bytes();
    const type = imageTypeOf(bytes);
    if (!env.aiApiKey || !type) return null;
    try {
      return await readSlipWithAi({ bytes, type }, await categoryService.list(authContext));
    } catch (error) {
      // The message only: what the slip says must never reach the logs.
      console.error(error instanceof Error ? error.message : "A slip could not be read");
      return null;
    }
  };

  /** The image is saved first, so it is never lost when reading fails. */
  const upload = async (authContext: AuthContext, image: Blob) => {
    const { userId } = authContext;
    const slipId = await slipImageService.add(authContext, image);
    const reading = await readSlip(authContext, image);
    if (reading) await slipRepository.saveReading(userId, slipId, reading);
    return { status: "needs_review" as const, slipId };
  };

  const readImage = slipImageService.read;

  /** The user's values become a transaction. Until then the slip counts nowhere. */
  const confirm = async (authContext: AuthContext, id: string, values: TransactionValues) => {
    const { userId } = authContext;
    const slip = await slipRepository.find(userId, id);
    if (!slip) throw notFound("Slip");
    if (slip.status !== "needs_review") throw new AppError("conflict", "This slip was already confirmed");
    return transactionService.create(authContext, values, id);
  };

  return { listToReview, upload, readImage, confirm };
};

export type SlipService = ReturnType<typeof createSlipService>;
