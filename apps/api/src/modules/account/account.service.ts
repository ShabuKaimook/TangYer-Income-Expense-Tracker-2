import type { AuthContext } from "@/utils/auth-context";
import { AppError, notFound } from "@/utils/errors";
import { cleanMaskedNumber } from "@/utils/masked-number";
import type { AccountRepository, AccountUpdate } from "@/repositories/table/account.repository";

const clean = (values: AccountUpdate): AccountUpdate => {
  const accountMasked = cleanMaskedNumber(values.accountMasked);
  const [bank, accountName] = [values.bank.trim(), values.accountName.trim()];
  if (!bank || !accountName) throw new AppError("invalid", "Bank and account name are required");
  return { bank, accountMasked, accountName };
};

export const createAccountService = (accountRepository: AccountRepository) => {
  const list = ({ userId }: AuthContext) => accountRepository.list(userId);

  const create = ({ userId }: AuthContext, values: AccountUpdate) =>
    accountRepository.create({ ...clean(values), userId });

  const update = async (authContext: AuthContext, id: string, values: AccountUpdate) => {
    const { userId } = authContext;
    const account = await accountRepository.update(userId, id, clean(values));
    if (!account) throw notFound("Account");
    return account;
  };

  /** Old transactions keep the bank of a deleted account. */
  const remove = async (authContext: AuthContext, id: string) => {
    const { userId } = authContext;
    if (!(await accountRepository.remove(userId, id))) throw notFound("Account");
  };

  /** For an account named inside another request. */
  const requireOwn = async (authContext: AuthContext, id: string) => {
    const { userId } = authContext;
    if (!(await accountRepository.find(userId, id))) throw new AppError("invalid", "Unknown account");
  };

  return { list, create, update, remove, requireOwn };
};

export type AccountService = ReturnType<typeof createAccountService>;
