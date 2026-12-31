import { env } from "@/env";
import type { AuthContext } from "@/utils/auth-context";
import { AppError, notFound } from "@/utils/errors";
import { imageTypeOf } from "@/utils/image-type";
import type { AccountService } from "@/modules/account/account.service";
import type { CategoryService } from "@/modules/category/category.service";
import type { PayeeService } from "@/modules/payee/payee.service";
import type { CategoryChoices } from "@/modules/slip/ai-answer";
import { readSlipWithAi } from "@/modules/slip/read-slip-with-ai";
import { createDraft } from "@/modules/slip/slip-draft";
import { createValues } from "@/modules/slip/slip-values";
import type { SlipImageService } from "@/modules/slip/slip-image.service";
import type { TransactionService, TransactionValues } from "@/modules/transaction/transaction.service";
import type { SlipRepository } from "@/repositories/table/slip.repository";

type Needs = {
  slipRepository: SlipRepository;
  slipImageService: SlipImageService;
  accountService: Pick<AccountService, "list">;
  categoryService: Pick<CategoryService, "list">;
  payeeService: Pick<PayeeService, "list">;
  transactionService: Pick<TransactionService, "create">;
};

export const createSlipService = ({
  slipRepository,
  slipImageService,
  accountService,
  categoryService,
  payeeService,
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

  /** null when the image is not a slip, or the AI has a problem. */
  const readSlip = async (image: Blob, categories: CategoryChoices) => {
    const bytes = await image.bytes();
    const type = imageTypeOf(bytes);
    if (!type) return null;
    try {
      return await readSlipWithAi({ bytes, type }, categories);
    } catch (error) {
      // The message only: what the slip says must never reach the logs.
      console.error(error instanceof Error ? error.message : "A slip could not be read");
      return null;
    }
  };

  /**
   * Reads the slip and saves it as a transaction at once. What the slip does not say gets a default.
   * Only the amount must be readable: a wrong amount would make every total wrong.
   */
  const upload = async (authContext: AuthContext, image: Blob) => {
    const { userId } = authContext;
    // First, so the same image never costs a second reading.
    const slipId = await slipImageService.add(authContext, image);
    // Without an AI the user fills in the form.
    if (!env.aiApiKey) return { status: "needs_review" as const, slipId };

    const categories = await categoryService.list(authContext);
    const reading = await readSlip(image, categories);
    if (!reading || reading.amountSatang === null) {
      // Nothing is kept, so the same image can be sent again.
      await slipImageService.remove(authContext, slipId);
      return { status: "unreadable" as const };
    }

    // Kept until the transaction is saved. If that fails, the user can still confirm the slip.
    await slipRepository.saveReading(userId, slipId, reading);
    const [accounts, savedNames] = await Promise.all([
      accountService.list(authContext),
      payeeService.list(authContext),
    ]);
    const { amountSatang } = reading;
    const slip = createDraft(reading, accounts);
    const { values, guessed } = createValues({ slip, amountSatang, savedNames, categories, now: new Date() });
    const transaction = await transactionService.create(authContext, values, slipId);
    return { status: "saved" as const, transaction, guessed };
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
