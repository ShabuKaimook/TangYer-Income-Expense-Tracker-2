import { text } from "@/utils/text";

const t = text.settingsPage.accounts;

const MIN_DIGITS = 3;
/** GSB shows 8 digits, such as `0203xxxx1045`. A full number has at least 10. */
const MAX_DIGITS = 8;

export const cleanMaskedNumber = (value: string) => value.trim().replace(/[X*•]/g, "x");

/** Returns what is wrong, or null. A full account number is never accepted. */
export const checkMaskedNumber = (value: string): string | null => {
  const clean = cleanMaskedNumber(value);
  if (!clean) return t.numberMissing;
  const digits = clean.replace(/\D/g, "").length;
  if (digits > MAX_DIGITS) return t.numberFull;
  if (!/^[\dx\s-]+$/.test(clean)) return t.numberCharacters;
  return digits < MIN_DIGITS ? t.numberShort : null;
};
