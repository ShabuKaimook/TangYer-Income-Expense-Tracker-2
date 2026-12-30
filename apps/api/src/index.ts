import { createApp } from "@/app";
import { openDatabase } from "@/db/open";
import { env } from "@/env";
import { createDiskStorage } from "@/utils/image-storage";

if (env.allowedEmails.length === 0) console.warn("ALLOWED_EMAILS is empty, so nobody can sign in");
createApp(openDatabase(), createDiskStorage(env.imageDir)).listen(env.port);
console.log(`API on http://localhost:${env.port}/api (${env.databaseDialect})`);
