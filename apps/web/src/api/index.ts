import * as server from "@/api/server";
import { env } from "@/env";
import * as sample from "@/mock/server";

/** Where the pages get their data. Only `features/<name>/queries.ts` may import this. */
export const { accounts, analytics, banks, budgets, categories, login, payees, slips, transactions, user } = env.useSampleData ? sample : server;

// The API has no tokens yet.
export const tokens = sample.tokens;
