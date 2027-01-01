import { afterAll, expect, spyOn, test } from "bun:test";
import { createTestApp } from "../../test/app";
import { sql } from "drizzle-orm";
import { logError } from "@/utils/errors";

const log = spyOn(console, "error").mockImplementation(() => {});
afterAll(() => log.mockRestore());

test("a failed query logs its reason, but never its values", async () => {
  const { database } = await createTestApp();
  const { categories } = database.tables;
  const error = await database.db
    .select()
    .from(categories)
    .where(sql`no_such_column = ${"ร้านกาแฟ 70 บาท"}`)
    .then(
      () => null,
      (reason: unknown) => reason,
    );
  expect(String(error)).toContain("ร้านกาแฟ");

  logError(error);
  const [line] = log.mock.calls[0] as [string];
  expect(line).toContain("no_such_column");
  expect(line).not.toContain("ร้านกาแฟ");
});
