import { AppError } from "@/utils/errors";

const MIN_DIGITS = 3;
/** GSB shows 8 digits, such as `0203xxxx1045`. A full number has at least 10. */
const MAX_DIGITS = 8;

const digitsOf = (value: string) => value.replace(/\D/g, "");

/** null when it is not a masked number. A full account number must never be stored. */
export const readMaskedNumber = (value: string) => {
  const masked = value.trim().toLowerCase();
  const digits = digitsOf(masked).length;
  return /^[\dx-]+$/.test(masked) && digits >= MIN_DIGITS && digits <= MAX_DIGITS ? masked : null;
};

export const cleanMaskedNumber = (value: string) => {
  const masked = readMaskedNumber(value);
  if (!masked)
    throw new AppError("invalid", `Use the masked number from a slip, with ${MIN_DIGITS} to ${MAX_DIGITS} digits`);
  return masked;
};

/**
 * Banks hide different digits of the same account: `xxx-x-x2345-x` and `xxx-xxx345-6`.
 * They match when one holds the digits of the other, or when the digits both show are the same.
 */
export const isSameMaskedNumber = (first: string, second: string) => {
  const [firstDigits, secondDigits] = [digitsOf(first), digitsOf(second)];
  if (firstDigits.includes(secondDigits) || secondDigits.includes(firstDigits)) return true;
  const [a, b] = [first.replaceAll("-", ""), second.replaceAll("-", "")];
  if (a.length !== b.length) return false;
  const shownByBoth = [...a].map((digit, index) => [digit, b[index]]).filter((pair) => !pair.includes("x"));
  return shownByBoth.length >= MIN_DIGITS && shownByBoth.every(([digit, other]) => digit === other);
};
