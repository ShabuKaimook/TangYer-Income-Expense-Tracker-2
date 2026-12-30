import { ApiError } from "@/api/errors";
import { text } from "@/utils/text";

const t = text.loginPage;

/** What went wrong, and what to do next. */
export const loginError = (error: unknown): string => {
  if (!(error instanceof ApiError)) return t.failed;
  if (error.reason === "EMAIL_NOT_ALLOWED") return t.notAllowed;
  if (error.code === "too_many") return t.tooMany;
  if (error.reason === "INVALID_TOKEN") return t.linkExpired;
  return error.code === "unauthorized" ? t.wrong : t.failed;
};

/** `?error=` in the address, when Google sends someone back without a login. */
export const googleError = (code: string): string => (code === "EMAIL_NOT_ALLOWED" ? t.notAllowed : t.googleFailed);
