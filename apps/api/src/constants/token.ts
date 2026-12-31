/** upload = the iOS Shortcut can only send slips. read = the widgets can only see totals. */
export const TOKEN_SCOPES = ["upload", "read"] as const;
export type TokenScope = (typeof TOKEN_SCOPES)[number];
