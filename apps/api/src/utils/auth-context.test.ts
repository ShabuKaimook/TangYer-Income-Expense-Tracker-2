import { expect, test } from "bun:test";
import { authContext } from "@/utils/auth-context";
import { asUser, createTestApp, ME, OTHER } from "../../test/app";

test("many requests at the same moment each keep their own user", async () => {
  const { call } = await createTestApp();
  const users = Array.from({ length: 40 }, (_, index) => (index % 2 ? ME : OTHER));
  const names = await Promise.all(users.map(async (userId) => (await call("GET", "/me", undefined, userId)).body.name));
  expect(names).toEqual(users.map((userId) => (userId === ME ? "Dev" : "Other")));
});

test("keeps the user while waiting, and has none outside a request", async () => {
  const read = (userId: string, wait: number) =>
    asUser(userId, async () => {
      await Bun.sleep(wait);
      const { userId: current } = authContext;
      return current;
    });
  expect(await Promise.all([read(ME, 6), read(OTHER, 2), read("a", 4)])).toEqual([ME, OTHER, "a"]);
  expect(() => authContext.userId).toThrow("Sign in first");
});
