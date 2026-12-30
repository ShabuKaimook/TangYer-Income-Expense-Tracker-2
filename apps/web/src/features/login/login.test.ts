import { expect, test } from "bun:test";
import { ApiError } from "@/api/errors";
import { googleError, loginError } from "@/features/login/errors";
import { safePath } from "@/features/login/return-to";
import { text } from "@/utils/text";

const t = text.loginPage;

test("after a login only pages of this app open", () => {
  expect(safePath("/summary?period=7d")).toBe("/summary?period=7d");
  for (const path of ["https://evil.example.com", "//evil.example.com", "/\\evil.example.com", "javascript:alert(1)", undefined])
    expect(safePath(path)).toBeUndefined();
});

test("each login problem says what to do", () => {
  expect(loginError(new ApiError("unauthorized", "", "INVALID_EMAIL_OR_PASSWORD"))).toBe(t.wrong);
  expect(loginError(new ApiError("unauthorized", "", "EMAIL_NOT_ALLOWED"))).toBe(t.notAllowed);
  expect(loginError(new ApiError("too_many"))).toBe(t.tooMany);
  expect(loginError(new ApiError("invalid", "", "INVALID_TOKEN"))).toBe(t.linkExpired);
  expect(loginError(new ApiError("failed"))).toBe(t.failed);
  expect(googleError("access_denied")).toBe(t.googleFailed);
});
