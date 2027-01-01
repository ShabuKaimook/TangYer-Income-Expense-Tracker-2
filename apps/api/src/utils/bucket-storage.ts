import { S3Client } from "bun";
import type { ImageStorage } from "@/utils/image-storage";

export type BucketOptions = { endpoint: string; bucket: string; accessKeyId: string; secretAccessKey: string };

const isMissing = (error: unknown) => (error as { code?: unknown } | null)?.code === "NoSuchKey";

/** Keeps the images in a private bucket, such as Cloudflare R2. Only the API reads them, never a public link. */
export const createBucketStorage = (options: BucketOptions): ImageStorage => {
  // Vercel sets AWS_REGION, and Bun would use it. R2 refuses a region of Amazon.
  const isR2 = options.endpoint.endsWith(".r2.cloudflarestorage.com");
  const bucket = new S3Client({ ...options, ...(isR2 && { region: "auto" }) });

  const put = async (key: string, bytes: Uint8Array) => {
    await bucket.write(key, bytes, { type: "application/octet-stream" });
  };

  const get = async (key: string) => {
    try {
      return await bucket.file(key).bytes();
    } catch (error) {
      if (isMissing(error)) return null;
      throw error;
    }
  };

  const remove = (key: string) => bucket.delete(key);

  return { put, get, remove };
};
