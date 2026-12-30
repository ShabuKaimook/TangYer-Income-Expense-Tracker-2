const ERROR_CODES = ["unauthorized", "not_found", "conflict", "invalid", "failed"] as const;
type ErrorCode = (typeof ERROR_CODES)[number];

/** What a page gets when a request fails. `failed` also means that the API cannot be reached. */
export class ApiError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string = code,
  ) {
    super(message);
  }
}

export const toErrorCode = (code: unknown): ErrorCode => ERROR_CODES.find((known) => known === code) ?? "failed";
