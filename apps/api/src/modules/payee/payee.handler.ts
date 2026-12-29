import type { WithId } from "@/utils/http";
import type { PayeeService, PayeeValues } from "@/modules/payee/payee.service";

type WithBody = { body: PayeeValues };

export const createPayeeHandler = (payeeService: PayeeService) => {
  const list = () => payeeService.list();

  const create = ({ body }: WithBody) => payeeService.create(body);

  const update = ({ params, body }: WithId & WithBody) => payeeService.update(params.id, body);

  const remove = async ({ params }: WithId) => {
    await payeeService.remove(params.id);
    return new Response(null, { status: 204 });
  };

  return { list, create, update, remove };
};

export type PayeeHandler = ReturnType<typeof createPayeeHandler>;
