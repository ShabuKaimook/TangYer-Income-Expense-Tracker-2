import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { waitUntil } from "@vercel/functions";
import { APIError, createAuthMiddleware } from "better-auth/api";
import type { Database } from "@/db/database";
import { env } from "@/env";
import type { DefaultCategoriesRepository } from "@/repositories/custom/default-categories.repository";
import type { User } from "@/repositories/table/user.repository";
import type { SendPasswordLink } from "@/utils/email";

const DAY = 60 * 60 * 24;
/** The longest that browsers keep a cookie. Every day of use starts it again, so the app stays signed in. */
const SESSION_DAYS = 400;
const NAME_MAX = 60;
/** The router puts the address of the caller here. */
export const CLIENT_IP_HEADER = "x-client-ip";

type Session = { user: Pick<User, "id" | "name" | "email">; cookies: string[] };

export type AuthOptions = {
  database: Database;
  defaultCategoriesRepository: DefaultCategoriesRepository;
  sendPasswordLink: SendPasswordLink;
  /** null for an email and password. */
  google?: { clientId: string; clientSecret: string } | null;
  allowedEmails?: string[];
  limitRequests?: boolean;
};

const noGoogleKeys = { accessToken: null, refreshToken: null, idToken: null };

/** Turned off while people sign in with Google. */
const PASSWORD_PATHS = [
  "/sign-in/email",
  "/request-password-reset",
  "/reset-password",
  "/reset-password/:token",
  "/change-password",
  "/verify-password",
];

/**
 * Login with Google when it is set up, and else with an email and password. Never both.
 * There is no sign-up. A person in `ALLOWED_EMAILS` uses their Google account, or asks for a link
 * and sets a password with it. Both prove that the email is theirs. "Forgot password" is the same link.
 */
export const createAuth = ({
  database,
  defaultCategoriesRepository,
  sendPasswordLink,
  google = env.google,
  allowedEmails = env.allowedEmails,
  limitRequests = true,
}: AuthOptions) => {
  const { loginMethods, sessions, users, verifications } = database.tables;
  const isAllowed = (email: string) => allowedEmails.includes(email.toLowerCase());

  const auth = betterAuth({
    appName: "TangYer",
    baseURL: env.appUrl,
    basePath: "/api/auth",
    secret: env.authSecret,
    trustedOrigins: [env.appUrl],
    database: drizzleAdapter(database.db, {
      provider: database.dialect === "postgres" ? "pg" : "sqlite",
      schema: { user: users, session: sessions, account: loginMethods, verification: verifications },
    }),

    emailAndPassword: {
      enabled: google === null,
      disableSignUp: true,
      minPasswordLength: 8,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, token }) => {
        if (!isAllowed(user.email)) return;
        // After the #, so the token never reaches a server log.
        await sendPasswordLink({ email: user.email, url: `${env.appUrl}/set-password#token=${token}` });
      },
      onPasswordReset: async ({ user }) => {
        const { internalAdapter } = await auth.$context;
        await internalAdapter.updateUser(user.id, { emailVerified: true });
      },
    },
    disabledPaths: google ? PASSWORD_PATHS : [],
    socialProviders: google ? { google: { ...google, prompt: "select_account" } } : {},
    user: {
      /** Runs before Google makes a user or signs one in. */
      validateUserInfo: ({ user, source }) => {
        if (!user.email || !isAllowed(user.email)) return { error: "EMAIL_NOT_ALLOWED" };
        if (source.method === "oauth" && !user.emailVerified) return { error: "EMAIL_NOT_VERIFIED" };
      },
    },
    account: {
      accountLinking: {
        // Someone who asked for a link but never used it has a user without a password, so nobody else can own it.
        requireLocalEmailVerified: false,
      },
    },
    // Where Google login ends when it fails, with `?error=`.
    onAPIError: { errorURL: `${env.appUrl}/login` },
    session: { expiresIn: SESSION_DAYS * DAY, updateAge: DAY },
    verification: { storeIdentifier: "hashed" },

    hooks: {
      /** The first link of an allowed person also makes their user. */
      before: createAuthMiddleware(async ({ path, body, context }) => {
        const email: unknown = body?.email;
        if (path !== "/request-password-reset" || typeof email !== "string" || !isAllowed(email)) return;
        const { internalAdapter } = context;
        if (await internalAdapter.findUserByEmail(email.toLowerCase())) return;
        // "Create account" sends a name too.
        const written = typeof body.name === "string" ? body.name.trim().slice(0, NAME_MAX) : "";
        const name = written || (email.split("@")[0] ?? email);
        await internalAdapter.createUser(
          { email: email.toLowerCase(), name, emailVerified: false },
          { method: "email-password" },
        );
      }),
    },
    databaseHooks: {
      // The app only needs to know who someone is, so it never keeps the keys to their Google account.
      account: {
        create: { before: async (account) => ({ data: { ...account, ...noGoogleKeys } }) },
        update: { before: async (account) => ({ data: { ...account, ...noGoogleKeys } }) },
      },
      session: {
        create: {
          before: async ({ userId }) => {
            const { internalAdapter } = await auth.$context;
            const user = await internalAdapter.findUserById(userId);
            if (!user || !isAllowed(user.email)) throw new APIError("FORBIDDEN", { code: "EMAIL_NOT_ALLOWED" });
            await defaultCategoriesRepository.add(userId);
          },
        },
      },
    },

    rateLimit: {
      enabled: limitRequests,
      customRules: {
        "/sign-in/email": { window: 60, max: 10 },
        "/request-password-reset": { window: 60, max: 3 },
      },
    },
    advanced: {
      // Better Auth turns this check off in tests by itself. Other websites must never act for a user.
      disableOriginCheck: false,
      disableCSRFCheck: false,
      database: { generateId: "uuid" },
      ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] },
      // The answer does not wait for the email, so its speed does not show which emails exist.
      // Vercel stops the API after an answer, unless it knows that something is still running.
      backgroundTasks: { handler: (task) => waitUntil(task.catch(() => console.error("A login task failed"))) },
    },
    logger: { level: "error" },
  });

  /** Who has this login cookie, or null. Checks the list each time, so removing an email works at once. */
  const findSession = async (headers: Headers): Promise<Session | null> => {
    const answer = await auth.api.getSession({ headers, returnHeaders: true });
    const user = answer.response?.user;
    if (!user || !isAllowed(user.email)) return null;
    // Set when the cookie is a day old, so people who use the app stay signed in.
    return { user, cookies: answer.headers.getSetCookie() };
  };

  /** Which login the web app shows. */
  const method = google ? ("google" as const) : ("password" as const);

  return { method, handler: auth.handler, api: auth.api, findSession, isAllowed };
};

export type LoginAuth = ReturnType<typeof createAuth>;
