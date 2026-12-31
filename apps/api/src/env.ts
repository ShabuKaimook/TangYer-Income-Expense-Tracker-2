import { DEFAULT_AI_BASE_URL, DEFAULT_AI_MODEL } from "./constants/ai";
import { readBanks } from "./utils/banks";

/** The only file that reads `process.env`. Everything else imports `env`. */
const loadEnv = () => {
  const read = (name: string, fallback: string) => process.env[name] || fallback;

  /** Vercel keeps no files, so the database and the images must be somewhere else. */
  const isVercel = process.env.VERCEL === "1";

  const databaseUrl = read("DATABASE_URL", "file:./data/dev.db");
  if (isVercel && databaseUrl.startsWith("file:")) throw new Error("On Vercel, set DATABASE_URL to Turso or Postgres");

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

  const isProduction = isVercel || process.env.NODE_ENV === "production";

  /** Where people open the web app. Links in emails and the login cookie use it. */
  const readAppUrl = () => {
    // Vercel knows the address of the app, also when it is your own domain.
    const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
    if (isVercel && !process.env.APP_URL && !domain) throw new Error("Set APP_URL to the address of the app");
    return new URL(read("APP_URL", isVercel ? `https://${domain}` : "http://localhost:5173")).origin;
  };
  const appUrl = readAppUrl();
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

  const readBucket = () => {
    const endpoint = process.env.S3_ENDPOINT;
    const bucket = process.env.S3_BUCKET;
    const accessKeyId = process.env.S3_ACCESS_KEY_ID;
    const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;
    // Cloudflare also shows the endpoint with the bucket behind it. Only the first part is needed.
    if (endpoint && bucket && accessKeyId && secretAccessKey)
      return { endpoint: new URL(endpoint).origin, bucket, accessKeyId, secretAccessKey };
    if (isVercel || endpoint || bucket || accessKeyId || secretAccessKey)
      throw new Error("Set S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY");
    return null;
  };

  return {
    isVercel,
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
    /** Where slip images go. null keeps them in `imageDir`. */
    bucket: readBucket(),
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
