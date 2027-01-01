import { afterAll, expect, spyOn, test } from "bun:test";
import { createTestApp, ME, OTHER } from "../../../test/app";

let answer: object = {};
const server = Bun.serve({
  port: 0,
  fetch: () => Response.json({ choices: [{ message: { content: JSON.stringify(answer) } }] }),
});
afterAll(() => server.stop(true));
const log = spyOn(console, "error").mockImplementation(() => {});
afterAll(() => log.mockRestore());

const { app, call } = await createTestApp({ aiBaseUrl: `http://localhost:${server.port}/v1/` });
const create = async (scope: string, userId = ME) =>
  (await call("POST", "/tokens", { name: "iPhone", scope }, userId)).body as { token: { id: string }; secret: string };
const { token, secret } = await create("upload");

const JPEG = [0xff, 0xd8, 0xff, 0xe0];
const send = async (authorization: string, body: string | Uint8Array<ArrayBuffer>, type = "image/jpeg") => {
  const headers = { authorization, ...(type && { "content-type": type }) };
  const response = await app.handle(new Request("http://test/api/shortcut/slips", { method: "POST", headers, body }));
  return [response.status, await response.text()] as const;
};
const picture = (id: number) => new Uint8Array([...JPEG, id]);
const total = async (userId = ME) => (await call("GET", "/transactions", undefined, userId)).body.total as number;
const slip = { is_slip: true, amount: "1,070.50", receiver: { name: "ร้านกาแฟ" }, expense_category: "อาหาร" };

test("saves a shared slip and answers with text for the notification", async () => {
  answer = slip;
  const [status, message] = await send(`Bearer ${secret}`, picture(1));
  expect([status, message]).toEqual([200, "บันทึกรายจ่าย ฿1,070.50 ร้านกาแฟ (อาหาร)\nเดาให้: ประเภท, หมวดหมู่, วันที่, บัญชี"]);
  expect([await total(), await total(OTHER)]).toEqual([1, 0]);

  // The code alone is enough, and so is a file without a type.
  expect((await send(secret, picture(2), ""))[0]).toBe(200);
  expect(await send(secret, picture(1))).toEqual([409, "เคยส่งสลิปนี้แล้ว ไม่ได้บันทึกซ้ำ"]);
  expect(await total()).toBe(2);
});

test("a picture that is not a slip saves nothing", async () => {
  answer = { is_slip: false };
  expect(await send(secret, picture(3))).toEqual([200, "อ่านจำนวนเงินไม่ได้ ยังไม่ได้บันทึก ลองอีกครั้งหรือจดเองในแอป"]);
  const tooLarge = new Uint8Array(4 * 1024 * 1024 + 1);
  tooLarge.set(JPEG);
  for (const wrong of ["hello", "", tooLarge])
    expect(await send(secret, wrong)).toEqual([422, "ส่งได้เฉพาะรูปที่ไม่เกิน 4 MB"]);
  expect(await total()).toBe(2);
});

test("only an upload token can send, and it can do nothing else", async () => {
  answer = slip;
  const read = await create("read");
  for (const wrong of ["", "Bearer", "Bearer nope", read.secret, `Bearer ${secret}x`]) {
    const [status, message] = await send(wrong, picture(4));
    expect([status, message]).toEqual([401, expect.stringContaining("รหัสเชื่อมต่อไม่ถูกต้อง")]);
  }
  for (const path of ["/transactions", "/slips?status=needs_review", "/tokens", "/widgets/month"]) {
    const headers = { authorization: `Bearer ${secret}` };
    expect((await app.handle(new Request(`http://test/api${path}`, { headers }))).status).toBe(401);
  }
  await call("DELETE", `/tokens/${token.id}`);
  expect((await send(secret, picture(5)))[0]).toBe(401);
  expect(await total()).toBe(2);
});
