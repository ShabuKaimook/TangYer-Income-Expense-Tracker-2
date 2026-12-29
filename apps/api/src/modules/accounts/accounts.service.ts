import { AppError, notFound } from "@/utils/errors";
import { cleanMaskedNumber } from "@/utils/masked-number";
import type { AccountRepository, AccountUpdate } from "@/repositories/table/account.repository";

const clean = (values: AccountUpdate): AccountUpdate => {
  const accountMasked = cleanMaskedNumber(values.accountMasked);
  const [bank, accountName] = [values.bank.trim(), values.accountName.trim()];
  if (!bank || !accountName) throw new AppError("invalid", "Bank and account name are required");
  return { bank, accountMasked, accountName };
};

export const createAccountsService = (accountRepository: AccountRepository) => {
  const list = accountRepository.list;

  const create = (userId: string, values: AccountUpdate) => accountRepository.create({ ...clean(values), userId });

  const update = async (userId: string, id: string, values: AccountUpdate) => {
    const account = await accountRepository.update(userId, id, clean(values));
    if (!account) throw notFound("Account");
    return account;
  };

  /** Old transactions keep the bank of a deleted account. */
  const remove = async (userId: string, id: string) => {
    if (!(await accountRepository.remove(userId, id))) throw notFound("Account");
  };

  /** For an account named inside another request. */
  const requireOwn = async (userId: string, id: string) => {
    if (!(await accountRepository.find(userId, id))) throw new AppError("invalid", "Unknown account");
  };

  return { list, create, update, remove, requireOwn };
};

export type AccountsService = ReturnType<typeof createAccountsService>;
