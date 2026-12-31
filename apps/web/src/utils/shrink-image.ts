/** The API accepts 4 MB. A little less leaves room for rounding. */
const MAX_BYTES = 3.9 * 1024 * 1024;
/** Long enough to read the small text of a receipt. */
const MAX_SIDE = 2400;

/** Slips are small and stay as they are. A large photo becomes a smaller JPEG. */
export const shrinkImage = async (image: File): Promise<File> => {
  if (image.size <= MAX_BYTES) return image;
  try {
    const bitmap = await createImageBitmap(image);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const small = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    return small ? new File([small], image.name, { type: small.type }) : image;
  } catch {
    // The browser cannot open this image. The API says no if it is too large.
    return image;
  }
};
