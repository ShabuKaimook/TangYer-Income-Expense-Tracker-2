import { afterEach, expect, spyOn, test } from "bun:test";
import { analytics, budgets, categories, transactions } from "@/api/server";

type Call = { method: string; url: string; body: unknown };
const calls: Call[] = [];
/** Answers each call in order. */
const answerWith = (...answers: [status: number, body?: unknown][]) => {
  calls.length = 0;
  const fake = async (url: unknown, init?: RequestInit) => {
    calls.push({ method: init?.method ?? "GET", url: String(url), body: init?.body });
    const [status, body] = answers.shift() ?? [500];
    return new Response(body === undefined ? null : JSON.stringify(body), { status });
  };
  spyOn(globalThis, "fetch").mockImplementation(fake as typeof fetch);
};
afterEach(() => void spyOn(globalThis, "fetch").mockRestore());

const input = { type: "expense", amountSatang: 100, name: "x", note: null, accountId: null, categoryId: "c", slipDate: "2026-12-29T08:00:00+07:00" } as const;
const saved = { ...input, id: "t1", category: null, bank: null, createdAt: "", slipImageUrl: null };

test("sends only the filters that are set", async () => {
  answerWith([200, { items: [], nextCursor: null, total: 0, dayNets: {} }]);
  await transactions.list({ month: "2026-12", categoryIds: ["a", "b"], minSatang: 0 }, null);
  expect(calls[0]?.url).toBe("/api/transactions?month=2026-12&minSatang=0&categoryIds=a%2Cb");
});

test("keeps the error code of the API, and calls everything else failed", async () => {
  answerWith([404, { error: { code: "not_found", message: "No" } }], [409, { error: { code: "conflict" } }], [502]);
  expect(transactions.get("a")).rejects.toMatchObject({ code: "not_found", message: "No" });
  expect(categories.list()).rejects.toMatchObject({ code: "conflict" });
  expect(categories.list()).rejects.toMatchObject({ code: "failed" });
});

test("a removed transaction has no answer to read", async () => {
  answerWith([204]);
  expect(await transactions.remove("t1")).toBeUndefined();
});

test("sends the image after the transaction, and takes the transaction back when that fails", async () => {
  const image = new File(["x"], "a.png", { type: "image/png" });
  answerWith([200, saved], [200, { ...saved, slipImageUrl: "/api/slips/s1/image" }]);
  expect((await transactions.create(input, image)).slipImageUrl).toBe("/api/slips/s1/image");
  expect((calls[1]?.body as FormData).get("image")).toBeInstanceOf(File);

  answerWith([200, saved], [422, { error: { code: "invalid" } }], [204]);
  expect(transactions.create(input, image)).rejects.toMatchObject({ code: "invalid" });
  await Bun.sleep(1);
  expect(calls.map(({ method, url }) => `${method} ${url}`)).toEqual([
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
