/** One side of a transfer, as the slip shows it. */
export type SlipParty = {
  name: string | null;
  /** A code from `env.banks`. */
  bank: string | null;
  /** Only the digits the slip shows, such as `xxx-x-x1234-x`. */
  accountMasked: string | null;
};

/** What a slip says. null means it could not be read. It never holds a guess. */
export type SlipReading = {
  amountSatang: number | null;
  /** ISO, in UTC. */
  slipDate: string | null;
  sender: SlipParty;
  receiver: SlipParty;
  note: string | null;
};

export type SlipImage = { bytes: Uint8Array; type: string };
