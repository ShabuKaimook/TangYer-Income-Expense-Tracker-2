import type { WithId, WithUser } from "@/utils/http";
import type { PayeeService, PayeeValues } from "@/modules/payee/payee.service";

type WithBody = { body: PayeeValues };

export const createPayeeHandler = (payeeService: PayeeService) => {
  const list = ({ userId }: WithUser) => payeeService.list(userId);

  const create = ({ userId, body }: WithUser & WithBody) => payeeService.create(userId, body);

  const update = ({ userId, params, body }: WithId & WithBody) => payeeService.update(userId, params.id, body);

  const remove = async ({ userId, params }: WithId) => {
    await payeeService.remove(userId, params.id);
    return new Response(null, { status: 204 });
  };

  return { list, create, update, remove };
};

export type PayeeHandler = ReturnType<typeof createPayeeHandler>;
