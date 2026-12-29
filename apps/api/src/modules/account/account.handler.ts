import type { WithId, WithAuth } from "@/utils/http";
import type { AccountService } from "@/modules/account/account.service";
import type { Account, AccountUpdate } from "@/repositories/table/account.repository";

const toResponse = ({ id, bank, accountMasked, accountName }: Account) => ({ id, bank, accountMasked, accountName });

export const createAccountHandler = (accountService: AccountService) => {
  const list = async ({ authContext }: WithAuth) => (await accountService.list(authContext)).map(toResponse);

  const create = async ({ authContext, body }: WithAuth & { body: AccountUpdate }) =>
    toResponse(await accountService.create(authContext, body));

  const update = async ({ authContext, params, body }: WithId & { body: AccountUpdate }) =>
    toResponse(await accountService.update(authContext, params.id, body));

  const remove = async ({ authContext, params }: WithId) => {
    await accountService.remove(authContext, params.id);
    return new Response(null, { status: 204 });
  };

  return { list, create, update, remove };
};

export type AccountHandler = ReturnType<typeof createAccountHandler>;
