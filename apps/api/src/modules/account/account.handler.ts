import type { WithId, WithUser } from "@/utils/http";
import type { AccountService } from "@/modules/account/account.service";
import type { Account, AccountUpdate } from "@/repositories/table/account.repository";

const toResponse = ({ id, bank, accountMasked, accountName }: Account) => ({ id, bank, accountMasked, accountName });

export const createAccountHandler = (accountService: AccountService) => {
  const list = async ({ userId }: WithUser) => (await accountService.list(userId)).map(toResponse);

  const create = async ({ userId, body }: WithUser & { body: AccountUpdate }) =>
    toResponse(await accountService.create(userId, body));

  const update = async ({ userId, params, body }: WithId & { body: AccountUpdate }) =>
    toResponse(await accountService.update(userId, params.id, body));

  const remove = async ({ userId, params }: WithId) => {
    await accountService.remove(userId, params.id);
    return new Response(null, { status: 204 });
  };

  return { list, create, update, remove };
};

export type AccountHandler = ReturnType<typeof createAccountHandler>;
