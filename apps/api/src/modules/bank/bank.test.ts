import { afterAll, expect, test } from "bun:test";
import { createTestApp } from "../../../test/app";
import { BANKS } from "@/constants/bank";
import { env } from "@/env";
import { createPrompt, readAnswer } from "@/modules/slip/ai-answer";
import { readBanks } from "@/utils/banks";

const usual = env.banks;
afterAll(() => {
  env.banks = usual;
});

test("without EXTRA_BANKS there are only the usual banks", () => {
  for (const empty of ["", " ", ","]) expect(readBanks(empty)).toEqual([...BANKS]);
});

test("adds banks, and gives a known code its new name in the same place", () => {
  const banks = readBanks(" truemoney : ทรูมันนี่ วอลเล็ท , KBANK:กสิกร,");
  expect(banks).toHaveLength(BANKS.length + 1);
  expect(banks[0]).toEqual({ code: "KBANK", name: "กสิกร" });
  expect(banks.at(-1)).toEqual({ code: "TRUEMONEY", name: "ทรูมันนี่ วอลเล็ท" });
});

test("says which part is wrong", () => {
  for (const wrong of ["TRUEMONEY", "ทรู:ทรูมันนี่", "A:x", "ABC:", `ABC:${"x".repeat(61)}`])
    expect(() => readBanks(`ICBCT:ไอซีบีซี,${wrong}`)).toThrow(`wrong: ${wrong}`);
});

test("an extra bank is in the list, and the AI knows it", async () => {
  env.banks = readBanks("TRUEMONEY:ทรูมันนี่");
  const { call } = await createTestApp();
  expect((await call("GET", "/banks")).body).toContainEqual({ code: "TRUEMONEY", name: "ทรูมันนี่" });

  expect(createPrompt([])).toContain("TRUEMONEY = ทรูมันนี่");
  const reading = readAnswer({ sender: { bank: "TrueMoney" }, receiver: { bank: "NOPE" } }, new Date(), []);
  expect([reading?.sender.bank, reading?.receiver.bank]).toEqual(["TRUEMONEY", null]);
});
