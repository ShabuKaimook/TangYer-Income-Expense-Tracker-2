import { afterAll, expect, test } from "bun:test";
import { api } from "@/api/axios";
import { analytics, budgets, categories, transactions } from "@/api/server";

type Answer = [status: number, body?: unknown];
const calls: { call: string; image: unknown }[] = [];
let answers: Answer[] = [];

/** A real server that gives these answers in order. */
const server = Bun.serve({
  port: 0,
  fetch: async (request) => {
    const { pathname, search } = new URL(request.url);
    const isForm = request.headers.get("content-type")?.startsWith("multipart/form-data");
    calls.push({ call: `${request.method} ${pathname}${search}`, image: isForm && (await request.formData()).get("image") });
    const [status, body] = answers.shift() ?? [500];
    return body === undefined ? new Response(null, { status }) : Response.json(body, { status });
  },
});
const usualUrl = api.defaults.baseURL;
api.defaults.baseURL = `http://localhost:${server.port}/api`;
afterAll(() => {
  api.defaults.baseURL = usualUrl;
  server.stop(true);
});
const answerWith = (...next: Answer[]) => {
  calls.length = 0;
  answers = next;
};

const input = { type: "expense", amountSatang: 100, name: "x", note: null, accountId: null, categoryId: "c", slipDate: "2026-12-29T08:00:00+07:00" } as const;
const saved = { ...input, id: "t1", category: null, bank: null, createdAt: "", slipImageUrl: null };

test("sends only the filters that are set", async () => {
  answerWith([200, { items: [], nextCursor: null, total: 0, dayNets: {} }]);
  await transactions.list({ month: "2026-12", categoryIds: ["a", "b"], minSatang: 0 }, null);
  const params = new URLSearchParams(calls[0]?.call.split("?")[1]);
  expect(Object.fromEntries(params)).toEqual({ month: "2026-12", minSatang: "0", categoryIds: "a,b" });
});

test("keeps the error code of the API, and calls everything else failed", async () => {
  answerWith([404, { error: { code: "not_found", message: "No" } }], [409, { error: { code: "conflict" } }], [502]);
  await expect(transactions.get("a")).rejects.toMatchObject({ code: "not_found", message: "No" });
  await expect(categories.list()).rejects.toMatchObject({ code: "conflict" });
  await expect(categories.list()).rejects.toMatchObject({ code: "failed" });
});

test("a removed transaction has no answer to read", async () => {
  answerWith([204]);
  expect(await transactions.remove("t1")).toBeUndefined();
});

test("sends the image after the transaction, and takes the transaction back when that fails", async () => {
  const image = new File(["x"], "a.png", { type: "image/png" });
  answerWith([200, saved], [200, { ...saved, slipImageUrl: "/api/slips/s1/image" }]);
  expect((await transactions.create(input, image)).slipImageUrl).toBe("/api/slips/s1/image");
  expect(calls[1]?.image).toBeInstanceOf(File);

  answerWith([200, saved], [422, { error: { code: "invalid" } }], [204]);
  await expect(transactions.create(input, image)).rejects.toMatchObject({ code: "invalid" });
  expect(calls.map(({ call }) => call)).toEqual([
    "POST /api/transactions",
    "PUT /api/transactions/t1/image",
    "DELETE /api/transactions/t1",
  ]);
});

test("a month without a budget is null", async () => {
  answerWith([200, { budget: null }]);
  expect(await budgets.get("2026-12")).toBeNull();
});

test("gives the bars their names", async () => {
  const money = { incomeSatang: 0, expenseSatang: 0 };
  const names = async (period: "1m" | "6m", key: string) => {
    answerWith([200, { period, bars: [{ key, ...money }] }]);
    return (await analytics.period(period)).bars.map(({ label, name }) => [label, name]);
  };
  expect(await names("1m", "2027-02-22")).toEqual([["22-28", "22-28 ก.พ."]]);
  expect(await names("6m", "2026-12")).toEqual([["ธ.ค.", "ธ.ค. 2569"]]);
});

test("an API that cannot be reached is a failed request", async () => {
  const url = api.defaults.baseURL;
  api.defaults.baseURL = "http://localhost:1/api";
  await expect(categories.list()).rejects.toMatchObject({ code: "failed" });
  api.defaults.baseURL = url;
});
