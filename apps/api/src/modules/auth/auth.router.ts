import { Elysia } from "elysia";
import { env } from "@/env";
import { CLIENT_IP_HEADER, type LoginAuth } from "@/modules/auth/auth";
import type { ErrorCode } from "@/utils/errors";

const codes: Record<number, ErrorCode> = {
  401: "unauthorized",
  403: "unauthorized",
  404: "not_found",
  429: "too_many",
};

/** Every other `/auth` path is answered by Better Auth. Its errors get the same shape as all others. */
export const createAuthRouter = ({ handler, method }: Pick<LoginAuth, "handler" | "method">) =>
  new Elysia()
    .get("/auth/method", () => ({ method }))
    .all(
      "/auth/*",
      async ({ request, server }) => {
        // Always set here, because a caller could send this header too.
        const headers = new Headers(request.headers);
        // Vercel writes the real address in this header itself. Anywhere else, a caller could make it up.
        const address = env.isVercel ? headers.get("x-real-ip") : server?.requestIP(request)?.address;
        headers.set(CLIENT_IP_HEADER, address ?? "127.0.0.1");
        const response = await handler(new Request(request, { headers }));
        if (response.status < 400) return response;

        const { code: reason, message } = (await response.json().catch(() => ({}))) as {
          code?: string;
          message?: string;
        };
        const code = response.status >= 500 ? "failed" : (codes[response.status] ?? "invalid");
        const error = { code, message: message ?? "The request failed", reason };
        return Response.json({ error }, { status: response.status });
      },
      { parse: "none" },
    );
