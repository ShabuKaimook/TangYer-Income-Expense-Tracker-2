import { BANKS, type Bank } from "../constants/bank";

/**
 * Reads `EXTRA_BANKS`, such as `TRUEMONEY:ทรูมันนี่,ICBCT:ไอซีบีซี ไทย`, and adds them to the usual banks.
 * A code that is already there gets the new name.
 */
export const readBanks = (extraBanks: string): Bank[] => {
  const banks = new Map(BANKS.map((bank) => [bank.code, bank]));
  for (const item of extraBanks.split(",")) {
    if (!item.trim()) continue;
    const [, code, name] = /^\s*([a-z0-9]{2,20})\s*:\s*(\S.{0,59}?)\s*$/i.exec(item) ?? [];
    if (!code || !name)
      throw new Error(`EXTRA_BANKS must look like CODE:name,CODE:name. This part is wrong: ${item.trim()}`);
    banks.set(code.toUpperCase(), { code: code.toUpperCase(), name });
  }
  return [...banks.values()];
};
