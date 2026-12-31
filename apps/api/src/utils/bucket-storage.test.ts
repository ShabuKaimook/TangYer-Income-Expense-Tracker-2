import { afterAll, expect, test } from "bun:test";
import { createBucketStorage } from "@/utils/bucket-storage";

/** Stands in for Cloudflare R2, which speaks the same language as Amazon S3. */
const files = new Map<string, Uint8Array>();
let broken = false;
const server = Bun.serve({
  port: 0,
  fetch: async (request) => {
    const path = new URL(request.url).pathname;
    const code = broken ? "AccessDenied" : "NoSuchKey";
    if (broken || !request.headers.get("authorization")?.includes("Credential=key-id/"))
      return new Response(`<Error><Code>${code}</Code><Message>No</Message></Error>`, { status: 403 });
    if (request.method === "PUT") files.set(path, await request.bytes());
    if (request.method === "DELETE") files.delete(path);
    if (request.method !== "GET") return new Response(null, { status: request.method === "PUT" ? 200 : 204 });
    const bytes = files.get(path);
    return bytes
      ? new Response(bytes.slice())
      : new Response(`<Error><Code>${code}</Code><Message>No</Message></Error>`, { status: 404 });
  },
});
afterAll(() => server.stop(true));

const storage = createBucketStorage({
  endpoint: `http://localhost:${server.port}`,
  bucket: "slips",
  accessKeyId: "key-id",
  secretAccessKey: "secret",
});

test("keeps, reads and removes an image", async () => {
  const bytes = new Uint8Array([137, 80, 78, 71, 0, 255]);
  await storage.put("user/slip", bytes);
  expect([...files.keys()]).toEqual(["/slips/user/slip"]);
  expect(await storage.get("user/slip")).toEqual(bytes);
  await storage.remove("user/slip");
  expect(await storage.get("user/slip")).toBeNull();
  // Like the disk: removing something that is gone is fine.
  await storage.remove("user/slip");
});

test("a wrong key is an error, and not a missing image", async () => {
  broken = true;
  expect(storage.put("user/slip", new Uint8Array([1]))).rejects.toThrow();
  expect(storage.get("user/slip")).rejects.toThrow();
});
