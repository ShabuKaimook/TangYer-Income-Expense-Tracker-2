import { isUniqueError } from "@/db/errors";
import type { AuthContext } from "@/utils/auth-context";
import { AppError, notFound } from "@/utils/errors";
import type { ImageStorage } from "@/utils/image-storage";
import { imageTypeOf } from "@/utils/image-type";
import type { SlipRepository } from "@/repositories/table/slip.repository";

const duplicate = () => new AppError("conflict", "This image was already uploaded");

/** Keeps the image file and its record together. Slips and transactions both use it. */
export const createSlipImageService = (slipRepository: SlipRepository, imageStorage: ImageStorage) => {
  /** Saved as waiting for review. It is done once a transaction uses it. */
  const add = async (authContext: AuthContext, image: Blob) => {
    const { userId } = authContext;
    const bytes = await image.bytes();
    const imageType = imageTypeOf(bytes);
    if (!imageType) throw new AppError("invalid", "The file must be a JPEG, PNG, WebP or HEIC image");
    const imageHash = new Bun.CryptoHasher("sha256").update(bytes).digest("hex");
    if (await slipRepository.findByHash(userId, imageHash)) throw duplicate();

    const id = crypto.randomUUID();
    const imageKey = `${userId}/${id}`;
    await imageStorage.put(imageKey, bytes);
    try {
      await slipRepository.create({ userId, id, imageKey, imageType, imageHash, status: "needs_review" });
    } catch (error) {
      await imageStorage.remove(imageKey);
      // The same image was sent twice at the same moment.
      throw isUniqueError(error) ? duplicate() : error;
    }
    return id;
  };

  const read = async (authContext: AuthContext, id: string) => {
    const { userId } = authContext;
    const slip = await slipRepository.find(userId, id);
    const bytes = slip && (await imageStorage.get(slip.imageKey));
    if (!bytes) throw notFound("Image");
    return { bytes, type: slip.imageType };
  };

  const remove = async (authContext: AuthContext, id: string) => {
    const { userId } = authContext;
    const slip = await slipRepository.remove(userId, id);
    if (slip) await imageStorage.remove(slip.imageKey);
  };

  return { add, read, remove };
};

export type SlipImageService = ReturnType<typeof createSlipImageService>;
