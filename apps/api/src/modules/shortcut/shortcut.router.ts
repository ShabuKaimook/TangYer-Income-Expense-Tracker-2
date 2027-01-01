import { Elysia } from "elysia";
import type { ShortcutHandler } from "@/modules/shortcut/shortcut.handler";
import { errorMessageOf } from "@/modules/shortcut/shortcut-message";
import { AppError, logError, statusOf } from "@/utils/errors";
import type { TokenAuth } from "@/utils/token-middleware";

/** Answers in plain Thai text, also for errors, because the iPhone shows the answer as it is. */
export const createShortcutRouter = (uploadToken: TokenAuth, shortcutHandler: ShortcutHandler) =>
  new Elysia({ prefix: "/shortcut" })
    .onError(({ error, status }) => {
      const message = errorMessageOf(error);
      if (error instanceof AppError) return status(statusOf(error.code), message);
      logError(error);
      return status(500, message);
    })
    .use(uploadToken)
    .post("/slips", shortcutHandler.uploadSlip, { parse: "none" });
