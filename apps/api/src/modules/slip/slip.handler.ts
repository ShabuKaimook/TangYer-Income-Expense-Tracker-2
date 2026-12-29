import type { WithId, WithImage, WithUser } from "@/utils/http";
import type { SlipService } from "@/modules/slip/slip.service";
import { toResponse, toValues } from "@/modules/transaction/transaction.handler";
import type { transactionBody } from "@/modules/transaction/transaction.schema";

export const createSlipHandler = (slipService: SlipService) => {
  const list = async ({ userId }: WithUser) =>
    (await slipService.listToReview(userId)).map((slip) => ({ ...slip, imageUrl: `/api/slips/${slip.id}/image` }));

  const upload = ({ userId, body }: WithUser & WithImage) => slipService.upload(userId, body.image);

  const image = async ({ userId, params }: WithId) => {
    const { bytes, type } = await slipService.readImage(userId, params.id);
    return new Response(bytes, {
      // Private: only this user's browser may keep it.
      headers: { "content-type": type, "x-content-type-options": "nosniff", "cache-control": "private, max-age=86400" },
    });
  };

  const confirm = async ({ userId, params, body }: WithId & { body: typeof transactionBody.static }) =>
    toResponse(await slipService.confirm(userId, params.id, toValues(body)));

  return { list, upload, image, confirm };
};

export type SlipHandler = ReturnType<typeof createSlipHandler>;
