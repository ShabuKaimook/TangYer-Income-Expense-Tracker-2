import { isSameMaskedNumber } from "@/utils/masked-number";
import type { SlipParty, SlipReading } from "@/modules/slip/slip-reading";
import type { Account } from "@/repositories/table/account.repository";

const nobody: SlipParty = { name: null, bank: null, accountMasked: null };
const unread: SlipReading = { amountSatang: null, slipDate: null, sender: nobody, receiver: nobody, note: null };

/** The user's own account on one side of the slip. null when none fits, or more than one does. */
const findAccount = (accounts: Account[], { bank, accountMasked }: SlipParty) => {
  if (!accountMasked) return null;
  const found = accounts.filter(
    (account) =>
      (!bank || account.bank.toUpperCase() === bank) && isSameMaskedNumber(account.accountMasked, accountMasked),
  );
  return found.length === 1 ? (found[0] ?? null) : null;
};

const typeOf = (from: Account | null, to: Account | null) => {
  if (from && to) return "transfer";
  if (from) return "expense";
  return to ? "income" : null;
};

/**
 * What the review form starts with. It is made when the slip is opened, so an account added later still counts.
 * The web app picks the category from the saved names.
 */
export const createDraft = (reading: SlipReading | null, accounts: Account[]) => {
  const { amountSatang, slipDate, sender, receiver, note } = reading ?? unread;
  const [from, to] = [findAccount(accounts, sender), findAccount(accounts, receiver)];
  const type = typeOf(from, to);
  const missing: ("amount" | "date" | "type")[] = [];
  if (amountSatang === null) missing.push("amount");
  if (slipDate === null) missing.push("date");
  if (type === null) missing.push("type");
  return {
    missing,
    draft: {
      type,
      amountSatang,
      // An AI can misspell a Thai name, but the name of the user's own account is known.
      name: (type === "income" ? sender.name : (to?.accountName ?? receiver.name)) ?? "",
      note,
      accountId: (from ?? to)?.id ?? null,
      categoryId: null,
      slipDate,
    },
  };
};
