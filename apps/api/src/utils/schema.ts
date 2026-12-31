import { t } from "elysia";

/** `2026-12` */
export const month = t.String({ pattern: "^\\d{4}-(0[1-9]|1[0-2])$" });
/** Whole satang, up to 10,000 million baht, so sums stay exact. */
export const satang = ({ minimum }: { minimum: 0 | 1 }) => t.Integer({ minimum, maximum: 1_000_000_000_000 });
/**
 * The service checks what the file really is. This only stops large files early.
 * Vercel accepts 4.5 MB for a whole request. The web app makes larger images smaller before it sends them.
 */
export const imageBody = t.Object({ image: t.File({ maxSize: "4m" }) });
