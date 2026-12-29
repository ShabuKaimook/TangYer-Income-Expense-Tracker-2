import { AppError, notFound } from "@/utils/errors";
import type { SlipImages } from "@/modules/slips/slip-images.service";
import type { TransactionsService, TransactionValues } from "@/modules/transactions/transactions.service";
import type { SlipRepository } from "@/repositories/table/slip.repository";

/** No AI reads slips yet, so everything is missing. It must never guess. */
const unread = {
  missing: ["amount", "date", "type"],
  draft: { type: null, amountSatang: null, name: "", note: null, accountId: null, categoryId: null, slipDate: null },
} as const;

type Needs = {
  slipRepository: SlipRepository;
  images: SlipImages;
  transactions: Pick<TransactionsService, "create">;
};

export const createSlipsService = ({ slipRepository, images, transactions }: Needs) => {
  const listToReview = async (userId: string) =>
    (await slipRepository.listByStatus(userId, "needs_review")).map(({ id, createdAt }) => ({
      id,
      createdAt,
      ...unread,
    }));

  const upload = async (userId: string, image: Blob) => ({
    status: "needs_review" as const,
    slipId: await images.add(userId, image),
  });

  const readImage = images.read;

  /** The user's values become a transaction. Until then the slip counts nowhere. */
  const confirm = async (userId: string, id: string, values: TransactionValues) => {
    const slip = await slipRepository.find(userId, id);
    if (!slip) throw notFound("Slip");
    if (slip.status !== "needs_review") throw new AppError("conflict", "This slip was already confirmed");
    return transactions.create(userId, values, id);
  };

  return { listToReview, upload, readImage, confirm };
};

export type SlipsService = ReturnType<typeof createSlipsService>;
