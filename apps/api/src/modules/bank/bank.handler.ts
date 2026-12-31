import { env } from "@/env";

export const createBankHandler = () => {
  const list = () => env.banks;

  return { list };
};

export type BankHandler = ReturnType<typeof createBankHandler>;
