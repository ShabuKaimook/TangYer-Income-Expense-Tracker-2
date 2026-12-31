import type { Transaction, TransactionInput } from "@/utils/transactions";

/** A slip that waits for the user. No transaction exists until it is confirmed. */
export type Slip = {
  id: string;
  imageUrl: string;
  createdAt: string;
  /** What the AI could not read. It never guesses these. */
  missing: ("amount" | "date" | "type")[];
  /** The AI was not sure of the name. */
  nameGuessed: boolean;
  /** The category is always a guess, because a slip does not say it. */
  draft: Omit<TransactionInput, "type" | "amountSatang" | "slipDate"> & {
    type: TransactionInput["type"] | null;
    amountSatang: number | null;
    slipDate: string | null;
  };
};

/** What the server did with an uploaded image. */
export type UploadedSlip =
  | {
      status: "saved";
      transaction: Transaction;
      /** What the slip did not say, so a default or a guess was saved. */
      guessed: ("type" | "name" | "category" | "date" | "account")[];
    }
  /** No amount was found, so nothing was saved. */
  | { status: "unreadable" }
  /** The server has no AI, so the user types what the slip says. */
  | { status: "needs_review"; slipId: string };
