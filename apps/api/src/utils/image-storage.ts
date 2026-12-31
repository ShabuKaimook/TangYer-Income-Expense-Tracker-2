import { mkdir, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { env } from "@/env";
import { createBucketStorage } from "@/utils/bucket-storage";

/** A private place for slip images. */
export type ImageStorage = {
  put: (key: string, bytes: Uint8Array) => Promise<void>;
  /** null when it is missing. */
  get: (key: string) => Promise<Uint8Array<ArrayBuffer> | null>;
  remove: (key: string) => Promise<void>;
};

export const createDiskStorage = (folder: string): ImageStorage => {
  const put = async (key: string, bytes: Uint8Array) => {
    const path = join(folder, key);
    await mkdir(dirname(path), { recursive: true });
    await Bun.write(path, bytes);
  };

  const get = async (key: string) => {
    const file = Bun.file(join(folder, key));
    return (await file.exists()) ? file.bytes() : null;
  };

  const remove = (key: string) => rm(join(folder, key), { force: true });

  return { put, get, remove };
};

/** The bucket in `S3_…` when it is set, and else a folder on this computer. */
export const openImageStorage = () => (env.bucket ? createBucketStorage(env.bucket) : createDiskStorage(env.imageDir));
