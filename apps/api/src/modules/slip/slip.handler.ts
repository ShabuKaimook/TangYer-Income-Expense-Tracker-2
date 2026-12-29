import type { WithId, WithImage, WithAuth } from "@/utils/http";
import type { SlipService } from "@/modules/slip/slip.service";
import { toResponse, toValues } from "@/modules/transaction/transaction.handler";
import type { transactionBody } from "@/modules/transaction/transaction.schema";

export const createSlipHandler = (slipService: SlipService) => {
  const list = async ({ authContext }: WithAuth) =>
    (await slipService.listToReview(authContext)).map((slip) => ({ ...slip, imageUrl: `/api/slips/${slip.id}/image` }));

  const upload = ({ authContext, body }: WithAuth & WithImage) => slipService.upload(authContext, body.image);

  const image = async ({ authContext, params }: WithId) => {
    const { bytes, type } = await slipService.readImage(authContext, params.id);
    return new Response(bytes, {
      // Private: only this user's browser may keep it.
      headers: { "content-type": type, "x-content-type-options": "nosniff", "cache-control": "private, max-age=86400" },
    });
  };

  const confirm = async ({ authContext, params, body }: WithId & { body: typeof transactionBody.static }) =>
    toResponse(await slipService.confirm(authContext, params.id, toValues(body)));

  return { list, upload, image, confirm };
};

export type SlipHandler = ReturnType<typeof createSlipHandler>;
