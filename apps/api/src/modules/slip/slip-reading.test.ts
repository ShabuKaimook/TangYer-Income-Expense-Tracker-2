import { afterAll, expect, spyOn, test } from "bun:test";
import { eq } from "drizzle-orm";
import { createTestApp, OTHER } from "../../../test/app";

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

const { call, upload, database } = await createTestApp({ aiBaseUrl: `http://localhost:${server.port}/v1/` });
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
/** Uploads a new image, and returns how it looks on the review page. */
const read = async (userId?: string) => {
  requests = [];
  log.mockClear();
  const uploaded = await upload("POST", "/slips", new Blob([new Uint8Array([...PNG, image++])]), userId);
  expect(uploaded.status).toBe(200);
  const { body } = await call("GET", "/slips?status=needs_review", undefined, userId);
  return body.find(({ id }: { id: string }) => id === uploaded.body.slipId);
};
const nothing = { missing: ["amount", "date", "type"], draft: { type: null, amountSatang: null, name: "" } };

test("a slip from my account becomes an expense that is ready to confirm", async () => {
  answer = says(slip());
  const { id, missing, draft } = await read();
  expect(missing).toEqual([]);
  expect(draft).toEqual({
    type: "expense",
    amountSatang: 7000,
    name: "ร้านกาแฟ",
    note: "กาแฟ",
    accountId: mine,
    categoryId: categoryId("อาหาร"),
    slipDate: "2025-12-29T01:15:00.000Z",
  });

  const [{ path, key, body }] = requests as [(typeof requests)[0]];
  expect([path, key]).toEqual(["/v1/chat/completions", "Bearer test-key"]);
  expect(body.messages[0].content[1].image_url.url).toStartWith("data:image/png;base64,iVBORw0KGg");

  const { slips } = database.tables;
  const saved = async () => (await database.db.select().from(slips).where(eq(slips.id, id)))[0]?.reading;
  expect(await saved()).toMatchObject({ amountSatang: 7000 });
  const [food] = (await call("GET", "/categories")).body;
  expect((await call("POST", `/slips/${id}/confirm`, { ...draft, categoryId: food.id })).status).toBe(200);
  // The names and numbers of other people are not kept.
  expect(await saved()).toBeNull();
});

test("the accounts decide between income, transfer and not known", async () => {
  const stranger = { name: "แม่", bank: "KTB", account: "xxx-x-x4321-x" };
  const me = { name: "ฉัน", bank: "KBANK", account: "xxx-x-x1234-x" };
  answer = says(slip({ sender: stranger, receiver: me }));
  expect((await read()).draft).toMatchObject({ type: "income", name: "แม่", accountId: mine });

  answer = says(slip({ receiver: { name: "ฉัน", bank: "BBL", account: "xxx-xxx999-9" } }));
  expect((await read()).draft).toMatchObject({ type: "transfer", accountId: mine, name: "BBL" });

  // GSB shows more digits than other banks.
  const gsb = await account("GSB", "0203xxxx1045");
  answer = says(slip({ sender: { name: "ฉัน", bank: "GSB", account: "0203xxxx1045" } }));
  expect((await read()).draft).toMatchObject({ type: "expense", accountId: gsb });

  answer = says(slip({ sender: { ...me, bank: "SCB" } }));
  expect(await read()).toMatchObject({ missing: ["type"], draft: { type: null, accountId: null, name: "ร้านกาแฟ" } });
  expect(savings).toBeString();
});

test("guesses the category for the type, and marks a guessed name", async () => {
  const stranger = { name: "บริษัท", name_is_guess: true, bank: "KTB", account: "xxx-x-x4321-x" };
  const me = { name: "ฉัน", bank: "KBANK", account: "xxx-x-x1234-x" };
  const guesses = { expense_category: "เดินทาง", income_category: "เงินเดือน" };

  answer = says(slip({ ...guesses, sender: me, receiver: stranger }));
  expect(await read()).toMatchObject({ nameGuessed: true, draft: { name: "บริษัท", categoryId: categoryId("เดินทาง") } });
  // The AI can only choose from the names it was given.
  expect(requests[0]?.body.messages[0].content[0].text).toContain('"อาหาร","เดินทาง"');

  answer = says(slip({ ...guesses, sender: stranger, receiver: me }));
  expect((await read()).draft).toMatchObject({ type: "income", categoryId: categoryId("เงินเดือน") });

  // A transfer has no category, and the name of the user's own account is not a guess.
  answer = says(slip({ ...guesses, receiver: { ...stranger, bank: "BBL", account: "xxx-x-x9999-x" } }));
  expect(await read()).toMatchObject({
    nameGuessed: false,
    draft: { type: "transfer", name: "BBL", categoryId: null },
  });
});

test("the accounts of another user do not count, and an account added later does", async () => {
  answer = says(slip());
  const { id } = await read(OTHER);
  const find = async () =>
    (await call("GET", "/slips?status=needs_review", undefined, OTHER)).body.find((item: any) => item.id === id);
  expect((await find()).draft.type).toBeNull();
  await call("POST", "/accounts", { bank: "KBANK", accountMasked: "x-1234", accountName: "New" }, OTHER);
  expect((await find()).draft.type).toBe("expense");
});

test("the same image is an expense for the sender and income for the receiver", async () => {
  // OTHER is the receiver: their account is the other side of the same slip.
  await call("POST", "/accounts", { bank: "TTB", accountMasked: "xxx-x-x7777-x", accountName: "Family" }, OTHER);
  answer = says(slip({ receiver: { name: "ครอบครัว", bank: "TTB", account: "xxx-x-x7777-x" } }));
  const shared = new Blob([new Uint8Array([...PNG, 200, 200])]);
  const draftOf = async (userId?: string) => {
    const { status, body } = await upload("POST", "/slips", shared, userId);
    expect(status).toBe(200);
    const slips = (await call("GET", "/slips?status=needs_review", undefined, userId)).body;
    return slips.find(({ id }: { id: string }) => id === body.slipId).draft;
  };
  // OTHER also got the sender's number in an earlier test, so it is removed first.
  for (const { id, bank } of (await call("GET", "/accounts", undefined, OTHER)).body)
    if (bank === "KBANK") await call("DELETE", `/accounts/${id}`, undefined, OTHER);

  expect(await draftOf()).toMatchObject({ type: "expense", name: "ครอบครัว", accountId: mine });
  expect(await draftOf(OTHER)).toMatchObject({ type: "income", name: "ฉัน" });
});

test("what the AI could not read stays empty", async () => {
  answer = says("```json\n" + slip({ amount: null, time: null }) + "\n```");
  expect(await read()).toMatchObject({ missing: ["amount", "date"], draft: { type: "expense", slipDate: null } });
});

test("a failed reading keeps the slip, and logs no slip data", async () => {
  for (const bad of [says("ร้านกาแฟ 70 บาท"), says("{ร้านกาแฟ"), says('{"is_slip":false}'), () => Response.json({})]) {
    answer = bad;
    expect(await read()).toMatchObject(nothing);
    expect(JSON.stringify(log.mock.calls)).not.toContain("กาแฟ");
  }
  answer = () => Response.json({ error: { message: "test-key is wrong", code: "invalid_api_key" } }, { status: 401 });
  expect(await read()).toMatchObject(nothing);
  expect(requests).toHaveLength(1);
  expect(log.mock.calls).toEqual([["The AI could not read a slip: status 401 invalid_api_key"]]);
});

test("waits and asks again when the free plan is busy", async () => {
  answer = () =>
    requests.length === 1 ? new Response(null, { status: 429, headers: { "retry-after": "1" } }) : says(slip())();
  expect((await read()).missing).toEqual([]);
  expect(requests).toHaveLength(2);
  // Longer than the app waits, so it does not even try.
  answer = () => new Response(null, { status: 429, headers: { "retry-after": "600" } });
  expect(await read()).toMatchObject(nothing);
  expect(requests).toHaveLength(1);
});
