import type { WithId, WithImage } from "@/utils/http";
import type { SlipService } from "@/modules/slip/slip.service";
import { toResponse, toValues } from "@/modules/transaction/transaction.handler";
import type { transactionBody } from "@/modules/transaction/transaction.schema";

export const createSlipHandler = (slipService: SlipService) => {
  const list = async () =>
    (await slipService.listToReview()).map((slip) => ({ ...slip, imageUrl: `/api/slips/${slip.id}/image` }));

  const upload = ({ body }: WithImage) => slipService.upload(body.image);

  const image = async ({ params }: WithId) => {
    const { bytes, type } = await slipService.readImage(params.id);
    return new Response(bytes, {
      // Private: only this user's browser may keep it.
      headers: { "content-type": type, "x-content-type-options": "nosniff", "cache-control": "private, max-age=86400" },
    });
  };

  const confirm = async ({ params, body }: WithId & { body: typeof transactionBody.static }) =>
    toResponse(await slipService.confirm(params.id, toValues(body)));

  return { list, upload, image, confirm };
};

export type SlipHandler = ReturnType<typeof createSlipHandler>;
