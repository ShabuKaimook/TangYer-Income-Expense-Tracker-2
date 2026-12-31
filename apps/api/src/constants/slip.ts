export const SLIP_STATUSES = ["needs_review", "done"] as const;
export type SlipStatus = (typeof SLIP_STATUSES)[number];

/** Saved when the AI gives no name at all. */
export const UNKNOWN_NAME = "ไม่ทราบชื่อ";
