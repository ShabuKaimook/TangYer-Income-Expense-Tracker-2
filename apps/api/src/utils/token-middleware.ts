import { Elysia } from "elysia";
import type { TokenScope } from "@/constants/token";
import type { TokenService } from "@/modules/token/token.service";
import { AppError } from "@/utils/errors";

/**
 * Like the auth middleware, but for a widget or Shortcut that sends `Authorization: Bearer <token>`.
 * "Bearer" may be left out, so people can paste only their code.
 */
export const createTokenMiddleware = (tokenService: Pick<TokenService, "findOwner">, scope: TokenScope) =>
  new Elysia({ name: `token-${scope}` }).derive({ as: "scoped" }, async ({ request }) => {
    const [, secret] = /^(?:Bearer )?(\S+)$/i.exec(request.headers.get("authorization") ?? "") ?? [];
    const authContext = secret ? await tokenService.findOwner(secret, scope) : null;
    if (!authContext) throw new AppError("unauthorized", "The token is wrong or was removed");
    return { authContext };
  });

export type TokenAuth = ReturnType<typeof createTokenMiddleware>;
