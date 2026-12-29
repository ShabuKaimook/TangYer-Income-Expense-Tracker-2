import { TRANSACTIONS_PER_PAGE } from "@/constants/transaction";
import { AppError } from "@/utils/errors";
import type { WithId, WithImage, WithUser } from "@/utils/http";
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
  const list = async ({ userId, query }: WithUser & { query: typeof listQuery.static }) => {
    const { cursor, limit = TRANSACTIONS_PER_PAGE, categoryIds, ...filters } = query;
    const ids = categoryIds?.split(",").filter(Boolean);
    const page = await transactionService.list(userId, { ...filters, categoryIds: ids }, cursor, limit);
    return { ...page, items: page.items.map(toResponse) };
  };

  const get = async ({ userId, params }: WithId) => toResponse(await transactionService.get(userId, params.id));

  const create = async ({ userId, body }: WithUser & WithBody) =>
    toResponse(await transactionService.create(userId, toValues(body)));

  const update = async ({ userId, params, body }: WithId & WithBody) =>
    toResponse(await transactionService.update(userId, params.id, toValues(body)));

  const setImage = async ({ userId, params, body }: WithId & WithImage) =>
    toResponse(await transactionService.setImage(userId, params.id, body.image));

  const remove = async ({ userId, params }: WithId) => {
    await transactionService.remove(userId, params.id);
    return new Response(null, { status: 204 });
  };

  return { list, get, create, update, setImage, remove };
};

export type TransactionHandler = ReturnType<typeof createTransactionHandler>;
