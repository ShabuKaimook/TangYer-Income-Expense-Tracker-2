import { TRANSACTIONS_PER_PAGE } from "@/constants/transaction";
import { AppError } from "@/utils/errors";
import type { WithId, WithImage } from "@/utils/http";
import type { listQuery, transactionBody } from "@/modules/transaction/transaction.schema";
import type { TransactionService, TransactionValues } from "@/modules/transaction/transaction.service";

type WithBody = { body: typeof transactionBody.static };

export const toValues = ({ slipDate, ...rest }: WithBody["body"]): TransactionValues => {
  const date = new Date(slipDate);
  if (Number.isNaN(date.getTime())) throw new AppError("invalid", "The date does not exist");
  return { ...rest, slipDate: date };
};

/** The image is private, so the client gets a link to the API and never to the storage. */
export const toResponse = <Row extends { slipId: string | null }>({ slipId, ...row }: Row) => ({
  ...row,
  slipImageUrl: slipId === null ? null : `/api/slips/${slipId}/image`,
});

export const createTransactionHandler = (transactionService: TransactionService) => {
  const list = async ({ query }: { query: typeof listQuery.static }) => {
    const { cursor, limit = TRANSACTIONS_PER_PAGE, categoryIds, ...filters } = query;
    const ids = categoryIds?.split(",").filter(Boolean);
    const page = await transactionService.list({ ...filters, categoryIds: ids }, cursor, limit);
    return { ...page, items: page.items.map(toResponse) };
  };

  const get = async ({ params }: WithId) => toResponse(await transactionService.get(params.id));

  const create = async ({ body }: WithBody) => toResponse(await transactionService.create(toValues(body)));

  const update = async ({ params, body }: WithId & WithBody) =>
    toResponse(await transactionService.update(params.id, toValues(body)));

  const setImage = async ({ params, body }: WithId & WithImage) =>
    toResponse(await transactionService.setImage(params.id, body.image));

  const remove = async ({ params }: WithId) => {
    await transactionService.remove(params.id);
    return new Response(null, { status: 204 });
  };

  return { list, get, create, update, setImage, remove };
};

export type TransactionHandler = ReturnType<typeof createTransactionHandler>;
