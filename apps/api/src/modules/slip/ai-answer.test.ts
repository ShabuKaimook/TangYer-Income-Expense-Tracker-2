import { expect, test } from "bun:test";
import { readAnswer } from "@/modules/slip/ai-answer";
import { isSameMaskedNumber } from "@/utils/masked-number";

const now = new Date("2026-12-31T03:00:00+07:00");
const slip = {
  is_slip: true,
  amount: "1,250.50",
  day: 30,
  month: 12,
  year: 69,
  time: "00:15",
  sender: { name: "นาย ทดสอบ  ก.", bank: "KBANK", account: "XXX-X-X1234-X" },
  receiver: { name: "ร้านกาแฟ", bank: "scb", account: "•••-•••567-8" },
  note: null,
};
const categories = [
  { id: "food", kind: "expense", name: "อาหาร" },
  { id: "travel", kind: "expense", name: "เดินทาง" },
  { id: "salary", kind: "income", name: "เงินเดือน" },
] as const;
const read = (changes: object) => readAnswer({ ...slip, ...changes }, now, categories);

test("turns what is printed into satang, Bangkok time and clean parts", () => {
  expect(read({})).toEqual({
    amountSatang: 125050,
    slipDate: "2026-12-29T17:15:00.000Z",
    sender: { name: "นาย ทดสอบ ก.", nameGuessed: false, bank: "KBANK", accountMasked: "xxx-x-x1234-x" },
    receiver: { name: "ร้านกาแฟ", nameGuessed: false, bank: "SCB", accountMasked: "xxx-xxx567-8" },
    note: null,
    expenseCategoryId: "food",
    incomeCategoryId: null,
  });
});

test.each([
  ["70", 7000],
  ["฿0.07", 7],
  ["1.1 บาท", 110],
  ["8.29", 829],
  [55.5, 5550],
  ["0.00", null],
  ["-5", null],
  ["1.234", null],
  ["about 50", null],
  [null, null],
  [{}, null],
])("reads the amount %p", (amount, satang) => expect(read({ amount })?.amountSatang).toBe(satang));

test.each([69, 2569, 26, 2026, "2569"])("reads the year %p as 2026", (year) =>
  expect(read({ year })?.slipDate).toBe("2026-12-29T17:15:00.000Z"),
);

test.each([
  { day: 31, month: 2 },
  { month: 13 },
  { day: 31, time: "04:00" },
  { time: null },
  { time: "25:00" },
  { day: null },
  { year: "next" },
])("leaves the date empty for %p", (changes) => expect(read(changes)?.slipDate).toBeNull());

test("never keeps a full account number or an unknown bank", () => {
  const sender = { name: 5, bank: "toString", account: "123-4-56789-0" };
  expect(read({ sender })?.sender).toEqual({ name: null, nameGuessed: false, bank: null, accountMasked: null });
});

test("only a clear no means it is not a slip", () => {
  for (const is_slip of [false, "false"]) expect(read({ is_slip })).toBeNull();
  for (const is_slip of [true, "true", null, undefined]) expect(read({ is_slip })?.amountSatang).toBe(125050);
  for (const answer of [null, [], "slip", {}]) expect(readAnswer(answer, now, categories)?.amountSatang).toBeNull();
});

test("reads a QR payment to a shop, from MAKE by KBank", () => {
  const reading = read({
    amount: "100.00",
    year: 2026,
    time: "22:08",
    sender: { name: "SOMCHAI J", bank: "KBANK", account: "xxx-x-x1234-x" },
    receiver: { name: "COFFEE SHOP", nameGuessed: false, bank: null, account: "xxx-x-xxxxxx5678-x" },
  });
  expect(reading).toMatchObject({ amountSatang: 10000, slipDate: "2026-12-30T15:08:00.000Z" });
  expect(reading?.receiver).toEqual({
    name: "COFFEE SHOP",
    nameGuessed: false,
    bank: null,
    accountMasked: "xxx-x-xxxxxx5678-x",
  });
});

test.each([
  ["xxx-x-x1234-x", "x-1234", true],
  ["xxx-x-x2345-x", "xxx-xxx345-6", true],
  ["xxx-x-x2345-x", "xxx-xxx346-6", false],
  ["xxx-x-x1234-x", "xxx-x-x5678-x", false],
  ["xx1-x-x23xx-x", "xxx-x-xxx45-6", false],
])("%p and %p are the same account: %p", (first, second, same) => {
  expect(isSameMaskedNumber(first, second)).toBe(same);
});

test("a category is one of the user's own, and an unknown expense is food", () => {
  expect(read({ expense_category: " เดินทาง ", income_category: "เงินเดือน" })).toMatchObject({
    expenseCategoryId: "travel",
    incomeCategoryId: "salary",
  });
  for (const wrong of ["เงินเดือน", "Travel", null, {}])
    expect(read({ expense_category: wrong, income_category: "อาหาร" })).toMatchObject({
      expenseCategoryId: "food",
      incomeCategoryId: null,
    });
  expect(readAnswer(slip, now, [])?.expenseCategoryId).toBeNull();
});

test("remembers which names are a guess", () => {
  expect(read({ receiver: { name: "ร้านอาหาร", name_is_guess: true } })?.receiver.nameGuessed).toBe(true);
  expect(read({ receiver: { name: null, name_is_guess: true } })?.receiver.nameGuessed).toBe(false);
});
