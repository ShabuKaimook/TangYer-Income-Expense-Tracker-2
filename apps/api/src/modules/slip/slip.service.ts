import { authContext } from "@/utils/auth-context";
import { AppError, notFound } from "@/utils/errors";
import type { SlipImageService } from "@/modules/slip/slip-image.service";
import type { TransactionService, TransactionValues } from "@/modules/transaction/transaction.service";
import type { SlipRepository } from "@/repositories/table/slip.repository";

/** No AI reads slips yet, so everything is missing. It must never guess. */
const unread = {
  missing: ["amount", "date", "type"],
  draft: { type: null, amountSatang: null, name: "", note: null, accountId: null, categoryId: null, slipDate: null },
} as const;

type Needs = {
  slipRepository: SlipRepository;
  slipImageService: SlipImageService;
  transactionService: Pick<TransactionService, "create">;
};

export const createSlipService = ({ slipRepository, slipImageService, transactionService }: Needs) => {
  const listToReview = async () =>
    (await slipRepository.listByStatus(authContext.userId, "needs_review")).map(({ id, createdAt }) => ({
      id,
      createdAt,
      ...unread,
    }));

  const upload = async (image: Blob) => ({
    status: "needs_review" as const,
    slipId: await slipImageService.add(image),
  });

  const readImage = slipImageService.read;

  /** The user's values become a transaction. Until then the slip counts nowhere. */
  const confirm = async (id: string, values: TransactionValues) => {
    const { userId } = authContext;
    const slip = await slipRepository.find(userId, id);
    if (!slip) throw notFound("Slip");
    if (slip.status !== "needs_review") throw new AppError("conflict", "This slip was already confirmed");
    return transactionService.create(values, id);
  };

  return { listToReview, upload, readImage, confirm };
};

export type SlipService = ReturnType<typeof createSlipService>;
