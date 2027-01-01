import { MAX_IMAGE_BYTES } from "@/constants/slip";
import { messageOf } from "@/modules/shortcut/shortcut-message";
import type { SlipService } from "@/modules/slip/slip.service";
import { AppError } from "@/utils/errors";
import type { WithAuth } from "@/utils/http";

export const createShortcutHandler = (slipService: Pick<SlipService, "upload">) => {
  /** The body is the image itself. In a Shortcut that is one choice, and a form needs more. */
  const uploadSlip = async ({ authContext, request }: WithAuth & { request: Request }) => {
    const tooLarge = () => new AppError("invalid", "The image is too large");
    if (Number(request.headers.get("content-length")) > MAX_IMAGE_BYTES) throw tooLarge();
    const image = await request.blob();
    if (image.size > MAX_IMAGE_BYTES) throw tooLarge();
    return messageOf(await slipService.upload(authContext, image));
  };

  return { uploadSlip };
};

export type ShortcutHandler = ReturnType<typeof createShortcutHandler>;
