import { TRANSACTIONS_PER_PAGE } from "@/constants/transaction";
import { AppError } from "@/utils/errors";
import type { WithId, WithImage, WithAuth } from "@/utils/http";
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
  const list = async ({ authContext, query }: WithAuth & { query: typeof listQuery.static }) => {
    const { cursor, limit = TRANSACTIONS_PER_PAGE, categoryIds, ...filters } = query;
    const ids = categoryIds?.split(",").filter(Boolean);
    const page = await transactionService.list(authContext, { ...filters, categoryIds: ids }, cursor, limit);
    return { ...page, items: page.items.map(toResponse) };
  };

  const get = async ({ authContext, params }: WithId) =>
    toResponse(await transactionService.get(authContext, params.id));

  const create = async ({ authContext, body }: WithAuth & WithBody) =>
    toResponse(await transactionService.create(authContext, toValues(body)));

  const update = async ({ authContext, params, body }: WithId & WithBody) =>
    toResponse(await transactionService.update(authContext, params.id, toValues(body)));

  const setImage = async ({ authContext, params, body }: WithId & WithImage) =>
    toResponse(await transactionService.setImage(authContext, params.id, body.image));

  const remove = async ({ authContext, params }: WithId) => {
    await transactionService.remove(authContext, params.id);
    return new Response(null, { status: 204 });
  };

  return { list, get, create, update, setImage, remove };
};

export type TransactionHandler = ReturnType<typeof createTransactionHandler>;
