import { DEFAULT_AI_BASE_URL, DEFAULT_AI_MODEL } from "./constants/ai";
import { readBanks } from "./utils/banks";

/** The only file that reads `process.env`. Everything else imports `env`. */
const loadEnv = () => {
  const read = (name: string, fallback: string) => process.env[name] || fallback;

  const databaseUrl = read("DATABASE_URL", "file:./data/dev.db");

  /** The start of the URL says which database it is. */
  const readDialect = () => {
    if (/^postgres(ql)?:/.test(databaseUrl)) return "postgres";
    if (/^(file|libsql|https?|wss?):/.test(databaseUrl)) return "sqlite";
    // The URL can hold a password, so it is never part of the message.
    throw new Error("DATABASE_URL must start with file:, libsql: or postgres:");
  };

  const readPort = () => {
    const port = Number(read("PORT", "3000"));
    if (!Number.isInteger(port) || port < 1 || port > 65_535) throw new Error("PORT must be from 1 to 65535");
    return port;
  };

  const isProduction = process.env.NODE_ENV === "production";

  /** Where people open the web app. Links in emails and the login cookie use it. */
  const appUrl = new URL(read("APP_URL", "http://localhost:5173")).origin;
  const isLocal = ["localhost", "127.0.0.1"].includes(new URL(appUrl).hostname);
  /** Only on your own computer. It may run without `AUTH_SECRET`, and prints links when there is no Resend. */
  const isDevelopment = isLocal && !isProduction;

  const readAuthSecret = () => {
    const secret = process.env.AUTH_SECRET || "";
    if (secret.length >= 32) return secret;
    if (isDevelopment && !secret) return "only-for-development-never-use-this-online";
    throw new Error("AUTH_SECRET must have at least 32 characters. Make one with: openssl rand -base64 32");
  };

  const readEmails = () =>
    (process.env.ALLOWED_EMAILS || "")
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean);

  const readGoogle = () => {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    if (clientId && clientSecret) return { clientId, clientSecret };
    if (clientId || clientSecret) throw new Error("Set both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET, or neither");
    return null;
  };

  return {
    appUrl,
    authSecret: readAuthSecret(),
    /** Only these people can sign in. */
    allowedEmails: readEmails(),
    /** When set, people sign in with Google. When null, with an email and password. */
    google: readGoogle(),
    resendApiKey: process.env.RESEND_API_KEY || undefined,
    emailFrom: read("EMAIL_FROM", "TangYer <onboarding@resend.dev>"),
    databaseUrl,
    databaseDialect: readDialect(),
    databaseAuthToken: process.env.DATABASE_AUTH_TOKEN || undefined,
    imageDir: read("IMAGE_DIR", "./data/slips"),
    port: readPort(),
    /** Reads the slips. Without a key, every slip waits for the user to fill it in. */
    aiApiKey: process.env.AI_API_KEY || undefined,
    aiBaseUrl: read("AI_BASE_URL", DEFAULT_AI_BASE_URL),
    aiModel: read("AI_MODEL", DEFAULT_AI_MODEL),
    /** The usual banks and the ones in `EXTRA_BANKS`. */
    banks: readBanks(process.env.EXTRA_BANKS || ""),
    isProduction,
    isDevelopment,
  };
};

export const env = loadEnv();
