import type { TransactionType } from "@/constants/transaction";
import { isSameMaskedNumber } from "@/utils/masked-number";
import type { SlipParty, SlipReading } from "@/modules/slip/slip-reading";
import type { Account } from "@/repositories/table/account.repository";

const nobody: SlipParty = { name: null, nameGuessed: false, bank: null, accountMasked: null };
const unread: SlipReading = {
  amountSatang: null,
  slipDate: null,
  sender: nobody,
  receiver: nobody,
  note: null,
  expenseCategoryId: null,
  incomeCategoryId: null,
};

/** The user's own account on one side of the slip. null when none fits, or more than one does. */
const findAccount = (accounts: Account[], { bank, accountMasked }: SlipParty) => {
  if (!accountMasked) return null;
  const found = accounts.filter(
    (account) =>
      (!bank || account.bank.toUpperCase() === bank) && isSameMaskedNumber(account.accountMasked, accountMasked),
  );
  return found.length === 1 ? (found[0] ?? null) : null;
};

const typeOf = (from: Account | null, to: Account | null): TransactionType | null => {
  if (from && to) return "transfer";
  if (from) return "expense";
  return to ? "income" : null;
};

/** An unknown type starts as an expense in the form, so it gets that category. */
const categoryOf = (type: TransactionType | null, { expenseCategoryId, incomeCategoryId }: SlipReading) => {
  if (type === "transfer") return null;
  // Slips that were read before categories were guessed have neither.
  return (type === "income" ? incomeCategoryId : expenseCategoryId) ?? null;
};

/**
 * What the review form starts with. It is made when the slip is opened, so an account added later still counts.
 * In the web app, a saved name wins over the category that the AI guessed.
 */
export const createDraft = (reading: SlipReading | null, accounts: Account[]) => {
  const slip = reading ?? unread;
  const { amountSatang, slipDate, sender, receiver, note } = slip;
  const [from, to] = [findAccount(accounts, sender), findAccount(accounts, receiver)];
  const type = typeOf(from, to);
  const other = type === "income" ? sender : receiver;
  // An AI can misspell a Thai name, but the name of the user's own account is known.
  const ownName = type === "income" ? null : to?.accountName;
  const missing: ("amount" | "date" | "type")[] = [];
  if (amountSatang === null) missing.push("amount");
  if (slipDate === null) missing.push("date");
  if (type === null) missing.push("type");
  return {
    missing,
    nameGuessed: !ownName && Boolean(other.nameGuessed),
    draft: {
      type,
      amountSatang,
      name: ownName ?? other.name ?? "",
      note,
      accountId: (from ?? to)?.id ?? null,
      categoryId: categoryOf(type, slip),
      slipDate,
    },
  };
};
