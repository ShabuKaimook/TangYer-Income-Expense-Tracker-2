import { expect, test } from "bun:test";
import { eq } from "drizzle-orm";
import { seedDatabase } from "@/db/seed";
import { createTestApp, OTHER } from "../../../test/app";

const { database, call } = await createTestApp();
const pets = { kind: "expense", name: "สัตว์เลี้ยง", icon: "pet", color: "teal" };

test("a user starts with the default categories, once", async () => {
  await seedDatabase(database);
  const { body } = await call("GET", "/categories");
  expect(body).toHaveLength(8);
  expect(body[0]).toEqual({
    id: expect.any(String),
    kind: "expense",
    name: "อาหาร",
    icon: "utensils",
    color: "orange",
    isDefault: true,
  });
});

test("adds and edits a category", async () => {
  const { body } = await call("POST", "/categories", { ...pets, name: "  สัตว์  เลี้ยง " });
  expect(body.name).toBe("สัตว์ เลี้ยง");
  expect((await call("PATCH", `/categories/${body.id}`, { ...pets, color: "pink" })).body).toEqual({
    ...pets,
    id: body.id,
    color: "pink",
    isDefault: false,
  });
});

test("a name is used once per type, ignoring case", async () => {
  const gym = { ...pets, name: "Gym", icon: "gym" };
  expect((await call("POST", "/categories", gym)).status).toBe(200);
  expect(await call("POST", "/categories", { ...gym, name: "gym" })).toMatchObject({
    status: 409,
    body: { error: { code: "conflict" } },
  });
  expect((await call("POST", "/categories", { ...gym, kind: "income" })).status).toBe(200);
});

test("refuses bad values and a change of type", async () => {
  for (const bad of [
    { name: "   " },
    { name: "ก".repeat(31) },
    { color: "gray" },
    { icon: "transfer" },
    { kind: "transfer" },
  ])
    expect((await call("POST", "/categories", { ...pets, ...bad })).status).toBe(422);
  const { id } = (await call("POST", "/categories", { ...pets, name: "ชนิด" })).body;
  expect((await call("PATCH", `/categories/${id}`, { ...pets, kind: "income" })).status).toBe(422);
});

test("a default category cannot be edited or removed", async () => {
  const before = (await call("GET", "/categories")).body;
  for (const { id, isDefault, ...values } of before.slice(0, 8)) {
    expect(isDefault).toBe(true);
    for (const change of [{ name: "ใหม่" }, { icon: "gym" }, { color: "teal" }])
      expect((await call("PATCH", `/categories/${id}`, { ...values, ...change })).status).toBe(409);
    expect((await call("DELETE", `/categories/${id}`)).status).toBe(409);
  }
  expect((await call("GET", "/categories")).body).toEqual(before);
});

const removeUsed = async (kind: "expense" | "income") => {
  const { id } = (await call("POST", "/categories", { ...pets, kind, name: "ชั่วคราว" })).body;
  const values = { type: kind, amountSatang: 500, accountId: null, name: "x", note: null, categoryId: id };
  const slipDate = "2026-11-10T12:00:00+07:00";
  const transaction = (await call("POST", "/transactions", { ...values, slipDate })).body;
  await call("POST", "/payees", { name: `ร้าน ${kind}`, accountMasked: null, categoryId: id });
  if (kind === "expense")
    await call("PUT", "/budgets/2026-11", { amountSatang: 900, categories: [{ categoryId: id, amountSatang: 400 }] });
  expect((await call("DELETE", `/categories/${id}`)).status).toBe(204);
  return { id, transactionId: transaction.id as string, values: { ...values, slipDate } };
};
const rowsOf = (id: string) => {
  const { categories } = database.tables;
  return database.db.select().from(categories).where(eq(categories.id, id));
};
const defaults = { expense: "อาหาร", income: "เงินเดือน" } as const;

for (const kind of ["expense", "income"] as const)
  for (const path of [
    "/transactions",
    "/transactions/:id",
    "/transactions?categoryIds=:default",
    "/analytics/months/2026-11",
    "/payees",
  ])
    test(`a removed ${kind} category waits, then moves on GET ${path}`, async () => {
      await database.db.delete(database.tables.payees);
      await database.db.delete(database.tables.transactions);
      const { id, transactionId, values } = await removeUsed(kind);
      expect((await call("GET", "/categories")).body.some((category: { id: string }) => category.id === id)).toBe(
        false,
      );
      expect((await call("POST", "/transactions", values)).status).toBe(422);
      expect((await call("DELETE", `/categories/${id}`)).status).toBe(404);
      // Nothing here shows the category, so it keeps waiting.
      for (const other of ["/transactions?month=2026-10", "/analytics/months/2026-10", "/budgets/2026-11"])
        await call("GET", other);
      expect(await rowsOf(id)).toHaveLength(1);

      const target = (await call("GET", "/categories")).body.find(
        ({ name }: { name: string }) => name === defaults[kind],
      );
      const shown = await call("GET", path.replace(":id", transactionId).replace(":default", target.id));
      expect(shown.status).toBe(200);
      expect(JSON.stringify(shown.body)).toContain(defaults[kind]);
      expect(JSON.stringify(shown.body)).not.toContain("categoryDeletedAt");
      expect(await rowsOf(id)).toEqual([]);
      expect((await call("GET", `/transactions/${transactionId}`)).body.category.name).toBe(defaults[kind]);
      expect((await call("GET", "/analytics/months/2026-11")).body.categories).toMatchObject([
        { category: { name: defaults[kind] }, amountSatang: 500 },
      ]);
      expect((await call("GET", "/payees")).body[0].category.name).toBe(defaults[kind]);
      if (kind === "expense")
        expect((await call("GET", "/budgets/2026-11")).body.budget).toMatchObject({
          amountSatang: 900,
          categories: [],
        });
    });

test("two requests at once move it once, and its name is free right away", async () => {
  const { transactionId } = await removeUsed("expense");
  const results = await Promise.all([1, 2, 3].map(() => call("GET", "/transactions")));
  expect(results.map(({ status }) => status)).toEqual([200, 200, 200]);
  expect((await call("GET", `/transactions/${transactionId}`)).body.category.name).toBe("อาหาร");

  const again = await removeUsed("expense");
  expect((await call("POST", "/categories", { ...pets, name: "ชั่วคราว" })).status).toBe(200);
  expect(await rowsOf(again.id)).toEqual([]);
});

test("another user cannot see, edit or remove it", async () => {
  const { id, ...food } = (await call("GET", "/categories")).body[0];
  expect((await call("GET", "/categories", undefined, OTHER)).body).toEqual([]);
  expect((await call("PATCH", `/categories/${id}`, food, OTHER)).status).toBe(404);
  expect((await call("DELETE", `/categories/${id}`, undefined, OTHER)).status).toBe(404);
});
