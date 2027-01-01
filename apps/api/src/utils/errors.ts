import { DrizzleQueryError } from "drizzle-orm/errors";

const statuses = { unauthorized: 401, not_found: 404, conflict: 409, invalid: 422 } as const;

type AppErrorCode = keyof typeof statuses;
/** Everything that `error.code` in an answer can be. */
export type ErrorCode = AppErrorCode | "too_many" | "failed";

/** Thrown by services. The app turns it into a response, so services do not know about HTTP. */
export class AppError extends Error {
  constructor(
    readonly code: AppErrorCode,
    message: string,
  ) {
    super(message);
  }
}

export const statusOf = (code: AppErrorCode) => statuses[code];

/** Also used for data of another user, so nobody learns that it exists. */
export const notFound = (what: string) => new AppError("not_found", `${what} not found`);

/**
 * Logs what went wrong, without what the user sent.
 * A failed query lists its values (names, amounts) in its own message, so only the reason behind it is logged.
 */
export const logError = (error: unknown) => {
  const reason = error instanceof DrizzleQueryError ? error.cause : error;
  console.error(reason instanceof Error ? `${reason.name}: ${reason.message}` : "Unknown error");
};
