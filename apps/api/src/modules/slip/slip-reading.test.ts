import { readdirSync } from "node:fs";
import { afterAll, expect, spyOn, test } from "bun:test";
import { eq } from "drizzle-orm";
import { createTestApp, ME, OTHER } from "../../../test/app";

/** Stands in for the AI service. Each test decides what it answers. */
let answer: () => Response;
let requests: { path: string; key: string | null; body: any }[] = [];
const server = Bun.serve({
  port: 0,
  fetch: async (request) => {
    const { pathname: path } = new URL(request.url);
    requests.push({ path, key: request.headers.get("authorization"), body: await request.json() });
    return answer();
  },
});
afterAll(() => server.stop(true));

const says = (content: string) => () => Response.json({ choices: [{ message: { content } }] });
const slip = (changes: object = {}) =>
  JSON.stringify({
    is_slip: true,
    amount: "70.00",
    day: 29,
    month: 12,
    year: 2568,
    time: "08:15",
    sender: { name: "ฉัน", bank: "KBANK", account: "xxx-x-x1234-x" },
    receiver: { name: "ร้านกาแฟ", bank: "SCB", account: "xxx-x-x5678-x" },
    note: "กาแฟ",
    ...changes,
  });

const { call, upload, database, imageFolder } = await createTestApp({
  aiBaseUrl: `http://localhost:${server.port}/v1/`,
});
const log = spyOn(console, "error").mockImplementation(() => {});
afterAll(() => log.mockRestore());

const account = async (bank: string, accountMasked: string) =>
  (await call("POST", "/accounts", { bank, accountMasked, accountName: bank })).body.id as string;
const mine = await account("KBANK", "xxx-x-x1234-x");
const savings = await account("BBL", "xxx-x-x9999-x");

const own = (await call("GET", "/categories")).body as { id: string; name: string }[];
const categoryId = (name: string) => own.find((category) => category.name === name)?.id;

let image = 0;
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
/** Uploads a new image, and returns the answer. */
const send = async (userId?: string) => {
  requests = [];
  log.mockClear();
  const { status, body } = await upload("POST", "/slips", new Blob([new Uint8Array([...PNG, image++])]), userId);
  expect(status).toBe(200);
  return body;
};
const waiting = async () => (await call("GET", "/slips?status=needs_review")).body;
const total = async () => (await call("GET", "/transactions")).body.total as number;
const me = { name: "ฉัน", bank: "KBANK", account: "xxx-x-x1234-x" };
const stranger = { name: "แม่", bank: "KTB", account: "xxx-x-x4321-x" };

test("a slip is saved at once, and nothing waits", async () => {
  answer = says(slip());
  const { status, transaction, guessed } = await send();
  expect([status, guessed]).toEqual(["saved", ["category"]]);
  expect(transaction).toMatchObject({
    type: "expense",
    amountSatang: 7000,
    name: "ร้านกาแฟ",
    note: "กาแฟ",
    accountId: mine,
    category: { name: "อาหาร" },
    slipDate: "2025-12-29T01:15:00.000Z",
  });
  expect(transaction.slipImageUrl).toStartWith("/api/slips/");
  expect(await waiting()).toEqual([]);
  expect((await call("GET", `/transactions/${transaction.id}`)).body.amountSatang).toBe(7000);

  const [{ path, key, body }] = requests as [(typeof requests)[0]];
  expect([path, key]).toEqual(["/v1/chat/completions", "Bearer test-key"]);
  expect(body.messages[0].content[1].image_url.url).toStartWith("data:image/png;base64,iVBORw0KGg");
  // The AI can only choose from the names it was given.
  expect(body.messages[0].content[0].text).toContain('"อาหาร","เดินทาง"');

  // The names and numbers of other people are not kept.
  const { slips } = database.tables;
  const slipId = transaction.slipImageUrl.split("/")[3];
  expect((await database.db.select().from(slips).where(eq(slips.id, slipId)))[0]).toMatchObject({
    status: "done",
    reading: null,
  });
});

test("what is not known becomes an expense for food, in cash, now", async () => {
  const nothing = { name: null, bank: null, account: null };
  answer = says(slip({ sender: nothing, receiver: nothing, time: null, note: null }));
  const { transaction, guessed } = await send();
  expect(transaction).toMatchObject({
    type: "expense",
    amountSatang: 7000,
    name: "ไม่ทราบชื่อ",
    accountId: null,
    bank: null,
    category: { name: "อาหาร" },
  });
  expect(Math.abs(Date.now() - new Date(transaction.slipDate).getTime())).toBeLessThan(10_000);
  expect(guessed).toEqual(["type", "name", "category", "date", "account"]);
});

test("the accounts decide between income and transfer", async () => {
  const guesses = { expense_category: "เดินทาง", income_category: "รายได้เสริม" };
  answer = says(slip({ ...guesses, sender: { ...stranger, name_is_guess: true }, receiver: me }));
  expect(await send()).toMatchObject({
    transaction: { type: "income", name: "แม่", accountId: mine, category: { name: "รายได้เสริม" } },
    guessed: ["name", "category"],
  });

  // Income without a category from the AI gets the first income category.
  answer = says(slip({ sender: stranger, receiver: me }));
  expect((await send()).transaction.category.name).toBe("เงินเดือน");

  answer = says(slip({ ...guesses, receiver: { name: "ฉัน", bank: "BBL", account: "xxx-xxx999-9" } }));
  expect(await send()).toMatchObject({
    transaction: { type: "transfer", accountId: mine, name: "BBL", category: null },
    guessed: [],
  });

  // GSB shows more digits than other banks.
  const gsb = await account("GSB", "0203xxxx1045");
  answer = says(slip({ ...guesses, sender: { name: "ฉัน", bank: "GSB", account: "0203xxxx1045" } }));
  expect((await send()).transaction).toMatchObject({ type: "expense", accountId: gsb, category: { name: "เดินทาง" } });
  expect(savings).toBeString();
});

test("a saved name wins over the AI, and decides the type when no account fits", async () => {
  const save = (name: string, category: string) =>
    call("POST", "/payees", { name, accountMasked: null, categoryId: categoryId(category) });
  await save("แมคโคร", "ของใช้");
  await save("นายจ้าง", "เงินเดือน");

  answer = says(slip({ receiver: { ...stranger, name: "บจก. สยามแม็คโคร" }, expense_category: "เดินทาง" }));
  expect(await send()).toMatchObject({ transaction: { category: { name: "ของใช้" } }, guessed: [] });

  answer = says(slip({ sender: stranger, receiver: { ...stranger, name: "นายจ้าง" } }));
  expect(await send()).toMatchObject({ transaction: { type: "income" }, guessed: ["account"] });

  // The account says expense, so a name saved as income does not change that.
  answer = says(slip({ receiver: { ...stranger, name: "นายจ้าง" } }));
  expect(await send()).toMatchObject({ transaction: { type: "expense" }, guessed: ["category"] });
});

test("the same image is an expense for the sender and income for the receiver", async () => {
  await call("POST", "/accounts", { bank: "TTB", accountMasked: "xxx-x-x7777-x", accountName: "Family" }, OTHER);
  await call("POST", "/categories", { kind: "income", name: "อื่นๆ", icon: "cash", color: "green" }, OTHER);
  answer = says(slip({ receiver: { name: "ครอบครัว", bank: "TTB", account: "xxx-x-x7777-x" } }));
  const shared = new Blob([new Uint8Array([...PNG, 200, 200])]);
  const save = async (userId?: string) => (await upload("POST", "/slips", shared, userId)).body.transaction;
  expect(await save()).toMatchObject({ type: "expense", name: "ครอบครัว", accountId: mine });
  expect(await save(OTHER)).toMatchObject({ type: "income", name: "ฉัน" });
  expect((await upload("POST", "/slips", shared)).status).toBe(409);
});

test("without an amount nothing is saved, and the same image can be sent again", async () => {
  const before = await total();
  const files = () => readdirSync(`${imageFolder}/${ME}`).length;
  const count = files();
  const picture = new Blob([new Uint8Array([...PNG, 201])]);
  for (const bad of [
    says(slip({ amount: null })),
    says("ร้านกาแฟ 70 บาท"),
    says("{ร้านกาแฟ"),
    says('{"is_slip":false}'),
    () => Response.json({}),
  ]) {
    answer = bad;
    log.mockClear();
    expect(await upload("POST", "/slips", picture)).toEqual({ status: 200, body: { status: "unreadable" } });
    expect(JSON.stringify(log.mock.calls)).not.toContain("กาแฟ");
  }
  expect([await total(), files(), await waiting()]).toEqual([before, count, []]);

  answer = says("```json\n" + slip() + "\n```");
  expect((await upload("POST", "/slips", picture)).body.status).toBe("saved");
});

test("a problem of the AI logs only its code", async () => {
  answer = () => Response.json({ error: { message: "test-key is wrong", code: "invalid_api_key" } }, { status: 401 });
  expect(await send()).toEqual({ status: "unreadable" });
  expect(requests).toHaveLength(1);
  expect(log.mock.calls).toEqual([["The AI could not read a slip: status 401 invalid_api_key"]]);
});

test("waits and asks again when the free plan is busy", async () => {
  answer = () =>
    requests.length === 1 ? new Response(null, { status: 429, headers: { "retry-after": "1" } }) : says(slip())();
  expect((await send()).status).toBe("saved");
  expect(requests).toHaveLength(2);
  // Longer than the app waits, so it does not even try.
  answer = () => new Response(null, { status: 429, headers: { "retry-after": "600" } });
  expect((await send()).status).toBe("unreadable");
  expect(requests).toHaveLength(1);
});
