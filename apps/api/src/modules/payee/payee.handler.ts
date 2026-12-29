import type { WithId, WithAuth } from "@/utils/http";
import type { PayeeService, PayeeValues } from "@/modules/payee/payee.service";

type WithBody = { body: PayeeValues };

export const createPayeeHandler = (payeeService: PayeeService) => {
  const list = ({ authContext }: WithAuth) => payeeService.list(authContext);

  const create = ({ authContext, body }: WithAuth & WithBody) => payeeService.create(authContext, body);

  const update = ({ authContext, params, body }: WithId & WithBody) =>
    payeeService.update(authContext, params.id, body);

  const remove = async ({ authContext, params }: WithId) => {
    await payeeService.remove(authContext, params.id);
    return new Response(null, { status: 204 });
  };

  return { list, create, update, remove };
};

export type PayeeHandler = ReturnType<typeof createPayeeHandler>;
