import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll } from "bun:test";
import { env } from "@/env";
import { createApp } from "@/app";
import type { LoginAuth } from "@/modules/auth/auth";
import { createUserRepository } from "@/repositories/table/user.repository";
import { createDiskStorage } from "@/utils/image-storage";
import { openTestDatabase } from "./database";
import { addTestUsers, ME } from "./seed";

export { ME, OTHER } from "./seed";

/** A real database in a temporary folder, with two users. */
export const createTestApp = async ({
  aiBaseUrl = "",
  allowedEmails = ["dev@example.com", "other@example.com"],
} = {}) => {
  // Never the real AI, even when `.env` has a key. A test can start its own stand-in and give its address.
  env.aiApiKey = aiBaseUrl ? "test-key" : undefined;
  env.aiBaseUrl = aiBaseUrl;
  const folder = mkdtempSync(join(tmpdir(), "slip-tracker-"));
  const database = openTestDatabase(folder);
  afterAll(async () => {
    await database.close();
    rmSync(folder, { recursive: true, force: true });
  });
  await database.migrate();
  await addTestUsers(database);
  // Tests say who they are with a header, so they do not have to sign in. `auth.test.ts` tests the real login.
  const findSession: LoginAuth["findSession"] = async (headers) => {
    const user = await createUserRepository(database).find(headers.get("x-user-id") ?? "");
    return user ? { user, cookies: [] } : null;
  };
  const app = createApp(database, createDiskStorage(join(folder, "images")), {
    google: null,
    findSession,
    allowedEmails,
  });

  const call = async (method: string, path: string, body?: unknown, userId = ME) => {
    const response = await app.handle(
      new Request(`http://test/api${path}`, {
        method,
        headers: { "x-user-id": userId, ...(body !== undefined && { "content-type": "application/json" }) },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
    );
    const text = await response.text();
    return { status: response.status, body: (text ? JSON.parse(text) : null) as any };
  };
  const upload = async (method: string, path: string, image: Blob, userId = ME) => {
    const body = new FormData();
    body.set("image", image, "slip");
    const response = await app.handle(
      new Request(`http://test/api${path}`, { method, headers: { "x-user-id": userId }, body }),
    );
    return { status: response.status, body: (await response.json()) as any };
  };
  const readImage = (path: string, userId = ME) =>
    app.handle(new Request(`http://test${path}`, { headers: { "x-user-id": userId } }));
  return { database, app, call, upload, readImage, imageFolder: join(folder, "images") };
};
