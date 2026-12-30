import type { AuthContext } from "@/utils/auth-context";
import { AppError, notFound } from "@/utils/errors";
import { imageTypeOf } from "@/utils/image-type";
import type { AccountService } from "@/modules/account/account.service";
import { createDraft } from "@/modules/slip/slip-draft";
import type { SlipImageService } from "@/modules/slip/slip-image.service";
import type { SlipReader, SlipReading } from "@/modules/slip/slip-reader";
import type { TransactionService, TransactionValues } from "@/modules/transaction/transaction.service";
import type { SlipRepository } from "@/repositories/table/slip.repository";

type Needs = {
  slipRepository: SlipRepository;
  slipImageService: SlipImageService;
  /** null when no AI is set up. Then the user fills in every slip. */
  slipReader: SlipReader | null;
  accountService: Pick<AccountService, "list">;
  transactionService: Pick<TransactionService, "create">;
};

/** For the logs: which parts were read, never what they say. */
const describeReading = (reading: SlipReading | null) => {
  if (!reading) return "the AI says this is not a slip";
  const { amountSatang, slipDate, sender, receiver } = reading;
  const parts = {
    amount: amountSatang,
    date: slipDate,
    "sender name": sender.name,
    "sender account": sender.accountMasked,
    "receiver name": receiver.name,
    "receiver account": receiver.accountMasked,
  };
  const list = (found: boolean) =>
    Object.entries(parts)
      .filter(([, value]) => (value !== null) === found)
      .map(([name]) => name)
      .join(", ") || "nothing";
  return `read ${list(true)}. Not found: ${list(false)}`;
};

export const createSlipService = ({
  slipRepository,
  slipImageService,
  slipReader,
  accountService,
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
  const readSlip = async (image: Blob) => {
    const bytes = await image.bytes();
    const type = imageTypeOf(bytes);
    if (!slipReader || !type) {
      console.log("Slip: not read, because AI_API_KEY is empty");
      return null;
    }
    const startedAt = Date.now();
    console.log(`Slip: reading ${type}, ${Math.round(bytes.length / 1024)} KB`);
    try {
      const reading = await slipReader({ bytes, type });
      const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);
      console.log(`Slip: ${describeReading(reading)} (${seconds}s)`);
      return reading;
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
    const reading = await readSlip(image);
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
