/**
 * The same rules as `features/payees/match.ts` in the web app. Change both together.
 * Ignores capitals, spaces, punctuation and Thai marks, so แมคโคร also finds แม็คโคร.
 * The marks are U+0E47 to U+0E4E.
 */
const normalizeName = (name: string) =>
  name
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\u0E47-\u0E4E]/g, "")
    .replace(/[^\p{L}\p{M}\p{N}]/gu, "");

/** The longest saved name inside this name, so "แมคโคร เฟรช" beats "แมคโคร". */
export const findSavedName = <Saved extends { name: string }>(saved: readonly Saved[], name: string): Saved | null => {
  const typed = normalizeName(name);
  const length = (item: Saved) => normalizeName(item.name).length;
  const found = saved.filter((item) => length(item) > 1 && typed.includes(normalizeName(item.name)));
  return found.sort((a, b) => length(b) - length(a))[0] ?? null;
};
