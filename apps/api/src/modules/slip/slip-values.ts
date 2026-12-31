import { UNKNOWN_NAME } from "@/constants/slip";
import { findSavedName } from "@/utils/saved-name";
import type { CategoryChoices } from "@/modules/slip/ai-answer";
import type { createDraft } from "@/modules/slip/slip-draft";
import type { TransactionValues } from "@/modules/transaction/transaction.service";
import type { CategoryKind } from "@/constants/category";

type SavedName = { name: string; category: { id: string; kind: string } | null };

type Needs = {
  slip: ReturnType<typeof createDraft>;
  amountSatang: number;
  savedNames: readonly SavedName[];
  categories: CategoryChoices;
  now: Date;
};

/** Parts that the slip did not say, so the user knows what to check. */
export type GuessedPart = "type" | "name" | "category" | "date" | "account";

/**
 * Fills in everything a transaction needs, so a slip is saved without asking.
 * Not known means: an expense, paid in cash, now. The category comes from a saved name, or else from the AI.
 */
export const createValues = ({ slip: { draft, nameGuessed }, amountSatang, savedNames, categories, now }: Needs) => {
  const savedAs = (kind: CategoryKind) => {
    const sameKind = savedNames.filter(({ category }) => category?.kind === kind);
    const category = findSavedName(sameKind, draft.name)?.category;
    return category ? { id: category.id, kind } : null;
  };

  const findSaved = () => {
    if (draft.type === "transfer") return null;
    if (draft.type) return savedAs(draft.type);
    return savedAs("expense") ?? savedAs("income");
  };

  const saved = findSaved();
  const type = draft.type ?? saved?.kind ?? "expense";
  const firstCategory = categories.find(({ kind }) => kind === type)?.id ?? null;
  const values: TransactionValues = {
    type,
    amountSatang,
    name: draft.name || UNKNOWN_NAME,
    note: draft.note,
    accountId: draft.accountId,
    categoryId: type === "transfer" ? null : (saved?.id ?? draft.categoryId ?? firstCategory),
    slipDate: draft.slipDate ? new Date(draft.slipDate) : now,
  };

  const guessed: GuessedPart[] = [];
  if (!draft.type && !saved) guessed.push("type");
  if (!draft.name || nameGuessed) guessed.push("name");
  if (type !== "transfer" && !saved) guessed.push("category");
  if (!draft.slipDate) guessed.push("date");
  if (!draft.accountId) guessed.push("account");
  return { values, guessed };
};
