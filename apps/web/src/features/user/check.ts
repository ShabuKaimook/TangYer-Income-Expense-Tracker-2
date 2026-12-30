import { text } from "@/utils/text";

const t = text.settingsPage.user;

export const PASSWORD_MIN = 8;

/** Only catches typing mistakes. The API decides for real. */
export const checkEmail = (email: string): string | null =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? null : t.emailInvalid;

export type PasswordDraft = { current: string; next: string; confirm: string };

/** What is wrong with each field, or null. */
export const checkNewPassword = ({ next, confirm }: Omit<PasswordDraft, "current">) => ({
  next: [...next].length < PASSWORD_MIN ? t.passwordHint(PASSWORD_MIN) : null,
  confirm: confirm === next ? null : t.confirmDifferent,
});

export const checkPasswords = ({ current, ...next }: PasswordDraft) => ({
  current: current ? null : t.currentMissing,
  ...checkNewPassword(next),
});
