import { expect, test } from "bun:test";
import { createTestApp, ME, OTHER } from "../../../test/app";
import { createWidgetService } from "@/modules/widget/widget.service";
import { calendar, inBangkok, MONTH } from "@/utils/date";

const allowedEmails = ["dev@example.com", "other@example.com"];
const { app, call, database } = await createTestApp({ allowedEmails });
const all = (await call("GET", "/categories")).body as { id: string; kind: string }[];
const [food, transport] = [all[0]!.id, all[1]!.id];
const salary = all.find(({ kind }) => kind === "income")!.id;

const create = async (scope: string, userId = ME) =>
  (await call("POST", "/tokens", { name: " iPhone ", scope }, userId)).body as {
    token: { id: string };
    secret: string;
  };
const read = async (path: string, secret?: string) => {
  const headers: Record<string, string> = secret ? { authorization: `Bearer ${secret}` } : {};
  const response = await app.handle(new Request(`http://test/api${path}`, { headers }));
  return { status: response.status, body: (await response.json()) as any };
};

test("a token is shown once, and only its hash is saved", async () => {
  const { token, secret } = await create("read");
  expect(secret).toMatch(/^tangyer_read_[\w-]{43}$/);
  expect(token).toMatchObject({ name: "iPhone", scope: "read", lastUsedAt: null });
  const list = await call("GET", "/tokens");
  expect(JSON.stringify(list.body)).not.toContain(secret);
  expect(list.body[0]).not.toHaveProperty("tokenHash");
  expect(JSON.stringify(await database.db.select().from(database.tables.apiTokens))).not.toContain(secret);

  expect((await read("/widgets/month", secret)).status).toBe(200);
  expect((await call("GET", "/tokens")).body[0].lastUsedAt).toBeString();
  expect((await call("DELETE", `/tokens/${token.id}`, undefined, OTHER)).status).toBe(404);
  expect((await call("DELETE", `/tokens/${token.id}`)).status).toBe(204);
  expect((await read("/widgets/month", secret)).status).toBe(401);
});

test("a widget token only reads widgets", async () => {
  const { secret } = await create("read");
  for (const path of ["/transactions", "/tokens", "/accounts", "/me"])
    expect((await read(path, secret)).status).toBe(401);
  const upload = await create("upload");
  for (const wrong of [undefined, "nope", upload.secret, `${secret}x`])
    expect((await read("/widgets/safe-to-spend", wrong)).status).toBe(401);
  // A login is not a token either.
  expect((await call("GET", "/widgets/month")).status).toBe(401);
});

test("a person who is removed from ALLOWED_EMAILS loses their widget too", async () => {
  const { secret } = await create("read", OTHER);
  expect((await read("/widgets/month", secret)).status).toBe(200);
  allowedEmails.pop();
  expect((await read("/widgets/month", secret)).status).toBe(401);
  allowedEmails.push("other@example.com");
});

test("refuses a token without a name or with another scope", async () => {
  for (const body of [{ name: " ", scope: "read" }, { name: "x", scope: "write" }, { name: "x" }])
    expect((await call("POST", "/tokens", body)).status).toBe(422);
});

test("shows the same numbers as the app, only for the owner", async () => {
  const month = inBangkok(new Date()).format(MONTH);
  const add = (values: object) =>
    call("POST", "/transactions", { accountId: null, note: null, slipDate: new Date().toISOString(), ...values });
  await add({ type: "income", amountSatang: 1_000_000, categoryId: salary, name: "Salary" });
  await add({ type: "expense", amountSatang: 30_000, categoryId: food, name: "Lunch" });
  await add({ type: "expense", amountSatang: 50_000, categoryId: transport, name: "Train" });
  const { secret } = await create("read");
  expect((await read("/widgets/safe-to-spend", secret)).body).toMatchObject({ dailySatang: null, budgetSatang: null });

  const categories = [{ categoryId: food, amountSatang: 40_000 }];
  expect((await call("PUT", `/budgets/${month}`, { amountSatang: 100_000, categories })).status).toBe(200);

  const { body } = await read("/widgets/month", secret);
  expect(body).toMatchObject({ month, incomeSatang: 1_000_000, expenseSatang: 80_000, netSatang: 920_000 });
  expect(body.budgetSatang).toBe(100_000);
  expect(body.latest).toHaveLength(3);
  expect(body.latest).toContainEqual({ type: "expense", name: "Lunch", amountSatang: 30_000, color: "orange" });

  const safe = (await read("/widgets/safe-to-spend", secret)).body;
  expect(safe.leftSatang).toBe(20_000);
  expect(safe.dailySatang).toBe(Math.floor(20_000 / safe.daysLeft));
  expect(safe.topCategories).toMatchObject([
    { name: "เดินทาง", amountSatang: 50_000, budgetSatang: null },
    { name: "อาหาร", amountSatang: 30_000, budgetSatang: 40_000 },
  ]);
  const other = await create("read", OTHER);
  expect((await read("/widgets/month", other.secret)).body).toMatchObject({ expenseSatang: 0, latest: [] });
});

test("both widgets use the color that the person chose", async () => {
  const { secret } = await create("read");
  const cardColors = async () =>
    [await read("/widgets/month", secret), await read("/widgets/safe-to-spend", secret)].map(
      ({ body }) => body.cardColor,
    );
  expect(await cardColors()).toEqual(["green", "green"]);

  expect(await call("PUT", "/me/widget-color", { color: "blue" })).toEqual({ status: 200, body: { color: "blue" } });
  expect((await call("GET", "/me/widget-color")).body).toEqual({ color: "blue" });
  expect(await cardColors()).toEqual(["blue", "blue"]);
  expect((await call("PUT", "/me/widget-color", { color: "light-pink" })).status).toBe(200);
  expect(await cardColors()).toEqual(["light-pink", "light-pink"]);
  expect((await call("GET", "/me/widget-color", undefined, OTHER)).body).toEqual({ color: "green" });

  for (const color of ["gray", "#ff0000", ""])
    expect((await call("PUT", "/me/widget-color", { color })).status).toBe(422);
  // The widget's own code can read the color, but not change it.
  const headers = { authorization: `Bearer ${secret}`, "content-type": "application/json" };
  const change = new Request("http://test/api/me/widget-color", { method: "PUT", headers, body: '{"color":"pink"}' });
  expect((await app.handle(change)).status).toBe(401);
});

test.each([
  ["2026-12-01T00:00:00+07:00", 100_000, 31, 3_225],
  ["2026-12-31T23:59:00+07:00", 100_000, 1, 100_000],
  ["2026-02-28T12:00:00+07:00", 100_000, 1, 100_000],
  ["2026-12-30T12:00:00+07:00", -5_000, 2, 0],
])("shares the budget over the days left at %p", async (time, left, daysLeft, dailySatang) => {
  const service = createWidgetService(
    {
      analyticsService: { month: async () => ({ expenseSatang: 200_000 - left, categories: [] }) as any },
      budgetService: { get: async () => ({ month: "2026-01", amountSatang: 200_000, categories: [] }) },
      transactionService: { list: async () => ({}) as any },
    },
    () => new Date(time),
  );
  const safe = await service.safeToSpend({ userId: ME, name: "", email: "" });
  expect(safe).toMatchObject({ daysLeft, dailySatang, leftSatang: left });
  expect(calendar(safe.month).isValid()).toBe(true);
});
