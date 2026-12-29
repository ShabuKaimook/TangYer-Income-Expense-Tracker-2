export const TRANSACTION_TYPES = ["expense", "income", "transfer"] as const;
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export const TRANSACTIONS_PER_PAGE = 30;
export const TRANSACTIONS_PER_PAGE_MAX = 100;
