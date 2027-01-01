export const SLIP_STATUSES = ["needs_review", "done"] as const;
export type SlipStatus = (typeof SLIP_STATUSES)[number];

/** Saved when the AI gives no name at all. */
export const UNKNOWN_NAME = "ไม่ทราบชื่อ";

/** Vercel accepts 4.5 MB for a whole request. */
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
