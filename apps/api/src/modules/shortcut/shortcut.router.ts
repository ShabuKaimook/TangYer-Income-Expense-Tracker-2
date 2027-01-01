import { Elysia } from "elysia";
import type { ShortcutHandler } from "@/modules/shortcut/shortcut.handler";
import { errorMessageOf } from "@/modules/shortcut/shortcut-message";
import { AppError, statusOf } from "@/utils/errors";
import type { TokenAuth } from "@/utils/token-middleware";

/** Answers in plain Thai text, also for errors, because the iPhone shows the answer as it is. */
export const createShortcutRouter = (uploadToken: TokenAuth, shortcutHandler: ShortcutHandler) =>
  new Elysia({ prefix: "/shortcut" })
    .onError(({ error, status }) => {
      const message = errorMessageOf(error);
      if (error instanceof AppError) return status(statusOf(error.code), message);
      // The message only: what the slip says must never reach the logs.
      console.error(error instanceof Error ? `${error.name}: ${error.message}` : "Unknown error");
      return status(500, message);
    })
    .use(uploadToken)
    .post("/slips", shortcutHandler.uploadSlip, { parse: "none" });
