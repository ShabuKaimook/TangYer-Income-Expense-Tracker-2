import { createApp } from "@/app";
import { openDatabase } from "@/db/open";
import { openImageStorage } from "@/utils/image-storage";

/** The API on Vercel. `index.ts` is the one for your own computer or server. */
const app = createApp(openDatabase(), openImageStorage());
Bun.serve({ fetch: app.fetch });
