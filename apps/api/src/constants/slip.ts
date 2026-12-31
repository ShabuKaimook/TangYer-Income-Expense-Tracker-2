export const SLIP_STATUSES = ["needs_review", "done"] as const;
export type SlipStatus = (typeof SLIP_STATUSES)[number];
