import { expect, test } from "bun:test";
import { checkEmail, checkPasswords } from "@/features/user/check";
import { text } from "@/utils/text";

const t = text.settingsPage.user;

test("an email must look like one", () => {
  expect(checkEmail(" new@example.com ")).toBeNull();
  expect(checkEmail("new@example")).toBe(t.emailInvalid);
  expect(checkEmail("")).toBe(t.emailInvalid);
});

test("a new password needs 8 characters and the same confirmation", () => {
  expect(checkPasswords({ current: "old", next: "12345678", confirm: "12345678" })).toEqual({
    current: null,
    next: null,
    confirm: null,
  });
  expect(checkPasswords({ current: "", next: "1234567", confirm: "123" })).toEqual({
    current: t.currentMissing,
    next: t.passwordHint(8),
    confirm: t.confirmDifferent,
  });
});
