import type { WithId, WithUser } from "@/utils/http";
import type { AccountsService } from "@/modules/accounts/accounts.service";
import type { Account, AccountUpdate } from "@/repositories/table/account.repository";

const toResponse = ({ id, bank, accountMasked, accountName }: Account) => ({ id, bank, accountMasked, accountName });

export const createAccountsHandler = (accounts: AccountsService) => {
  const list = async ({ userId }: WithUser) => (await accounts.list(userId)).map(toResponse);

  const create = async ({ userId, body }: WithUser & { body: AccountUpdate }) =>
    toResponse(await accounts.create(userId, body));

  const update = async ({ userId, params, body }: WithId & { body: AccountUpdate }) =>
    toResponse(await accounts.update(userId, params.id, body));

  const remove = async ({ userId, params }: WithId) => {
    await accounts.remove(userId, params.id);
    return new Response(null, { status: 204 });
  };

  return { list, create, update, remove };
};

export type AccountsHandler = ReturnType<typeof createAccountsHandler>;
