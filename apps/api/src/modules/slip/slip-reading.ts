/** One side of a transfer, as the slip shows it. */
export type SlipParty = {
  name: string | null;
  /** The name was hard to read or not on the slip, so the AI guessed it. */
  nameGuessed: boolean;
  /** A code from `env.banks`. */
  bank: string | null;
  /** Only the digits the slip shows, such as `xxx-x-x1234-x`. */
  accountMasked: string | null;
};

/** What a slip says. null means it could not be read. Only names and categories can be a guess. */
export type SlipReading = {
  amountSatang: number | null;
  /** ISO, in UTC. */
  slipDate: string | null;
  sender: SlipParty;
  receiver: SlipParty;
  note: string | null;
  /** The category that fits best if this is an expense, or if it is income. The slip itself never says. */
  expenseCategoryId: string | null;
  incomeCategoryId: string | null;
};

export type SlipImage = { bytes: Uint8Array; type: string };
