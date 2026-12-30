import { expect, test } from "bun:test";
import { createTestApp, ME, OTHER } from "../../../test/app";

const { call } = await createTestApp();

test("answers who is signed in, and 401 for nobody", async () => {
  expect(await call("GET", "/me")).toEqual({ status: 200, body: { name: "Dev", email: "dev@example.com" } });
  expect((await call("GET", "/me", undefined, OTHER)).body.name).toBe("Other");
  expect((await call("GET", "/me", undefined, "nobody")).status).toBe(401);
});

test("refuses a user that does not exist", async () => {
  expect(await call("GET", "/me", undefined, "nobody")).toMatchObject({
    status: 401,
    body: { error: { code: "unauthorized" } },
  });
});

test("answers unknown paths with the same error shape", async () => {
  expect(await call("GET", "/nope")).toMatchObject({ status: 404, body: { error: { code: "not_found" } } });
});

test("many requests at the same moment each keep their own user", async () => {
  const userIds = Array.from({ length: 40 }, (_, index) => (index % 2 ? ME : OTHER));
  const names = await Promise.all(userIds.map(async (id) => (await call("GET", "/me", undefined, id)).body.name));
  expect(names).toEqual(userIds.map((id) => (id === ME ? "Dev" : "Other")));
});
