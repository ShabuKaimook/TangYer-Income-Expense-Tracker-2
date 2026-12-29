import type { WithId } from "@/utils/http";
import type { AccountService } from "@/modules/account/account.service";
import type { Account, AccountUpdate } from "@/repositories/table/account.repository";

const toResponse = ({ id, bank, accountMasked, accountName }: Account) => ({ id, bank, accountMasked, accountName });

export const createAccountHandler = (accountService: AccountService) => {
  const list = async () => (await accountService.list()).map(toResponse);

  const create = async ({ body }: { body: AccountUpdate }) => toResponse(await accountService.create(body));

  const update = async ({ params, body }: WithId & { body: AccountUpdate }) =>
    toResponse(await accountService.update(params.id, body));

  const remove = async ({ params }: WithId) => {
    await accountService.remove(params.id);
    return new Response(null, { status: 204 });
  };

  return { list, create, update, remove };
};

export type AccountHandler = ReturnType<typeof createAccountHandler>;
