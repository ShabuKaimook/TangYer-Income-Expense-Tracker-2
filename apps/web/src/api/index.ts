import * as server from "@/api/server";
import { env } from "@/env";
import * as sample from "@/mock/server";

/** Where the pages get their data. Only `features/<name>/queries.ts` may import this. */
export const { accounts, analytics, budgets, categories, payees, slips, transactions } = env.useSampleData ? sample : server;

// The API has no tokens, and cannot change an email or password yet. Those need login first.
export const tokens = sample.tokens;
export const user: typeof sample.user = env.useSampleData ? sample.user : { ...sample.user, ...server.user };
