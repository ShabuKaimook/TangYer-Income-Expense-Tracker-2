import type { TransactionInput } from "@/utils/transactions";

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
