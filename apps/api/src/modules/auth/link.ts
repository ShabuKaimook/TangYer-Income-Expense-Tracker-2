import { openDatabase } from "@/db/open";
import { env } from "@/env";
import { createAuth } from "@/modules/auth/auth";
import { createDefaultCategoriesRepository } from "@/repositories/custom/default-categories.repository";
import { printPasswordLink } from "@/utils/email";

/** `bun run auth:link you@example.com` prints a link to set a password. For when no email can be sent. */
const email = process.argv[2]?.toLowerCase();
if (!email) throw new Error("Write the email after the command: bun run auth:link you@example.com");
if (!env.allowedEmails.includes(email)) throw new Error("Add this email to ALLOWED_EMAILS in .env first");

if (env.google) throw new Error("People sign in with Google now, so they need no password");

const database = openDatabase();
const defaultCategoriesRepository = createDefaultCategoriesRepository(database);
const { api } = createAuth({ database, defaultCategoriesRepository, sendPasswordLink: printPasswordLink });
await api.requestPasswordReset({ body: { email } });
await database.close();
