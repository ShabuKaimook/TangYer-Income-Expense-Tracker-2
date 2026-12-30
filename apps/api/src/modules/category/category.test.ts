import { expect, test } from "bun:test";
import { eq } from "drizzle-orm";
import { createDefaultCategoriesRepository } from "@/repositories/custom/default-categories.repository";
import { createTestApp, ME, OTHER } from "../../../test/app";

const { database, call } = await createTestApp();
const pets = { kind: "expense", name: "สัตว์เลี้ยง", icon: "pet", color: "teal" };

test("a user starts with the default categories, once", async () => {
  await createDefaultCategoriesRepository(database).add(ME);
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

const defaults = { expense: "อาหาร", income: "เงินเดือน" } as const;
const defaultOf = async (kind: "expense" | "income") =>
  (await call("GET", "/categories")).body.find(({ name }: { name: string }) => name === defaults[kind]).id as string;

/** A removed category with one transaction in October and one in November, and a payee. */
const removeUsed = async (kind: "expense" | "income") => {
  const { payees, transactions } = database.tables;
  await database.db.delete(payees);
  await database.db.delete(transactions);
  const { id } = (await call("POST", "/categories", { ...pets, kind, name: "ชั่วคราว" })).body;
  const values = { type: kind, amountSatang: 500, accountId: null, name: "x", note: null, categoryId: id };
  const add = async (slipDate: string) =>
    (await call("POST", "/transactions", { ...values, slipDate })).body.id as string;
  const [october, november] = [await add("2026-10-10T12:00:00+07:00"), await add("2026-11-10T12:00:00+07:00")];
  await call("POST", "/payees", { name: "ร้าน", accountMasked: null, categoryId: id });
  if (kind === "expense")
    await call("PUT", "/budgets/2026-11", { amountSatang: 900, categories: [{ categoryId: id, amountSatang: 400 }] });
  expect((await call("DELETE", `/categories/${id}`)).status).toBe(204);
  return { id, october, november, values };
};
/** What the database has, without loading it through the API. */
const savedCategory = async (id: string) => {
  const { transactions } = database.tables;
  return (await database.db.select().from(transactions).where(eq(transactions.id, id)))[0]!.categoryId;
};

for (const kind of ["expense", "income"] as const) {
  test(`a removed ${kind} category is gone at once, and no transaction changes`, async () => {
    const { id, october, november, values } = await removeUsed(kind);
    expect(JSON.stringify((await call("GET", "/categories")).body)).not.toContain(id);
    expect((await call("DELETE", `/categories/${id}`)).status).toBe(404);
    expect((await call("PATCH", `/categories/${id}`, { ...pets, kind })).status).toBe(404);
    const again = { ...values, slipDate: "2026-11-11T12:00:00+07:00" };
    expect((await call("POST", "/transactions", again)).status).toBe(422);
    if (kind === "expense")
      expect((await call("GET", "/budgets/2026-11")).body.budget).toEqual({
        month: "2026-11",
        amountSatang: 900,
        categories: [],
      });
    expect([await savedCategory(october), await savedCategory(november)]).toEqual([id, id]);
  });

  for (const path of ["/transactions?month=2026-11", "/transactions/:id"])
    test(`GET ${path} updates only the loaded ${kind}`, async () => {
      const { id, october, november } = await removeUsed(kind);
      const target = await defaultOf(kind);
      const { body } = await call("GET", path.replace(":id", november));
      const shown = body.items?.[0] ?? body;
      expect(shown.category).toMatchObject({ id: target, name: defaults[kind] });
      expect(shown).not.toHaveProperty("categoryDeletedAt");
      expect([await savedCategory(october), await savedCategory(november)]).toEqual([id, target]);
    });

  test(`filters and totals of ${kind} are right before anything was loaded`, async () => {
    const { id, october, november } = await removeUsed(kind);
    const target = await defaultOf(kind);
    const own = { type: kind, amountSatang: 70, accountId: null, name: "y", note: null, categoryId: target };
    await call("POST", "/transactions", { ...own, slipDate: "2026-11-12T12:00:00+07:00" });
    const { categories } = (await call("GET", "/analytics/months/2026-11")).body;
    expect(categories).toEqual([{ category: expect.objectContaining({ id: target }), amountSatang: 570 }]);
    expect([await savedCategory(october), await savedCategory(november)]).toEqual([id, id]);

    expect((await call("GET", `/transactions?categoryIds=${target}`)).body).toMatchObject({ total: 3 });
    expect([await savedCategory(october), await savedCategory(november)]).toEqual([target, target]);
  });

  test(`a saved name of a removed ${kind} category gets the default one`, async () => {
    await removeUsed(kind);
    const [payee] = (await call("GET", "/payees")).body;
    expect(payee).toMatchObject({ name: "ร้าน", category: { name: defaults[kind] } });
    expect(payee).not.toHaveProperty("categoryDeletedAt");
  });
}

test("a filter on another category does not find it", async () => {
  await removeUsed("expense");
  const transport = (await call("GET", "/categories")).body[1].id;
  expect((await call("GET", `/transactions?categoryIds=${transport}`)).body.total).toBe(0);
  expect((await call("GET", `/transactions?categoryIds=${await defaultOf("income")}`)).body.total).toBe(0);
});

test("a removed name can be used again and again", async () => {
  const pet = { ...pets, name: "ซ้ำ" };
  for (let round = 0; round < 3; round++) {
    const { status, body } = await call("POST", "/categories", pet);
    expect(status).toBe(200);
    expect((await call("POST", "/categories", pet)).status).toBe(409);
    expect((await call("DELETE", `/categories/${body.id}`)).status).toBe(204);
  }
});

test("many requests at once give the same answer", async () => {
  await removeUsed("expense");
  const results = await Promise.all(Array.from({ length: 5 }, () => call("GET", "/transactions")));
  for (const { status, body } of results) {
    expect(status).toBe(200);
    expect(body.items.map(({ category }: { category: { name: string } }) => category.name)).toEqual(["อาหาร", "อาหาร"]);
  }
});

test("another user cannot see, edit or remove it", async () => {
  const { id, ...food } = (await call("GET", "/categories")).body[0];
  expect((await call("GET", "/categories", undefined, OTHER)).body).toEqual([]);
  expect((await call("PATCH", `/categories/${id}`, food, OTHER)).status).toBe(404);
  expect((await call("DELETE", `/categories/${id}`, undefined, OTHER)).status).toBe(404);
});
