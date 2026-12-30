import { createApp } from "@/app";
import { AI_TIMEOUT_MS } from "@/constants/ai";
import { openDatabase } from "@/db/open";
import { env } from "@/env";
import { createDiskStorage } from "@/utils/image-storage";

if (env.allowedEmails.length === 0) console.warn("ALLOWED_EMAILS is empty, so nobody can sign in");
createApp(openDatabase(), createDiskStorage(env.imageDir)).listen({
  port: env.port,
  // Bun closes a quiet connection after 10 seconds by default, but an upload waits for the AI.
  idleTimeout: AI_TIMEOUT_MS / 1000 + 10,
});
const { aiApiKey, aiBaseUrl, aiModel } = env;
console.log(
  aiApiKey
    ? `Slips are read by ${aiModel} at ${new URL(aiBaseUrl).host}`
    : "AI_API_KEY is empty, so slips are not read",
);
console.log(`API on http://localhost:${env.port}/api (${env.databaseDialect})`);
