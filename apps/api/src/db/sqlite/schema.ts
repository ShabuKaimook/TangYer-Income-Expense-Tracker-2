import { sql } from "drizzle-orm";
import { check, foreignKey, index, integer, primaryKey, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
// Relative, because drizzle-kit reads this file too and does not know `@/`.
import { CATEGORY_KINDS } from "../../constants/category";
import { SLIP_STATUSES } from "../../constants/slip";
import { TOKEN_SCOPES } from "../../constants/token";
import { TRANSACTION_TYPES } from "../../constants/transaction";
import type { SlipReading } from "../../modules/slip/slip-reading";

const id = () =>
  text()
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());
const time = () => integer({ mode: "timestamp_ms" });
/** This default only counts whole seconds, so repositories send `createdAt` themselves. */
const createdAt = () =>
  time()
    .notNull()
    .default(sql`(unixepoch() * 1000)`);

export const users = sqliteTable("users", {
  id: id(),
  name: text().notNull(),
  email: text().notNull().unique(),
  /** True once the user opened a link from an email. */
  emailVerified: integer({ mode: "boolean" }).notNull().default(false),
  image: text(),
  /** One of `CATEGORY_COLORS`. Both Home Screen widgets use it. */
  widgetColor: text().notNull().default("green"),
  createdAt: createdAt(),
  updatedAt: time(),
});

const userId = () =>
  text()
    .notNull()
    .references(() => users.id);

// The next three belong to Better Auth, so their columns have the names it expects.

export const sessions = sqliteTable(
  "sessions",
  {
    id: id(),
    userId: userId(),
    token: text().notNull().unique(),
    expiresAt: time().notNull(),
    ipAddress: text(),
    userAgent: text(),
    createdAt: createdAt(),
    updatedAt: time().notNull(),
  },
  (table) => [index("sessions_user").on(table.userId)],
);

/** How a user signs in. Not a bank account: those are in `accounts`. */
export const loginMethods = sqliteTable(
  "login_methods",
  {
    id: id(),
    userId: userId(),
    /** `credential` is an email and password. */
    providerId: text().notNull(),
    accountId: text().notNull(),
    /** Only the hash. */
    password: text(),
    accessToken: text(),
    refreshToken: text(),
    idToken: text(),
    accessTokenExpiresAt: time(),
    refreshTokenExpiresAt: time(),
    scope: text(),
    createdAt: createdAt(),
    updatedAt: time().notNull(),
  },
  (table) => [
    index("login_methods_user").on(table.userId),
    uniqueIndex("login_methods_provider_account").on(table.providerId, table.accountId),
  ],
);

/** Links that were sent by email and not used yet. Only the hash of a link is saved. */
export const verifications = sqliteTable(
  "verifications",
  {
    id: id(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: time().notNull(),
    createdAt: createdAt(),
    updatedAt: time().notNull(),
  },
  (table) => [index("verifications_identifier").on(table.identifier)],
);

export const accounts = sqliteTable(
  "accounts",
  {
    id: id(),
    userId: userId(),
    bank: text().notNull(),
    accountMasked: text().notNull(),
    accountName: text().notNull(),
    /** Kept after a delete, so old transactions still know their bank. */
    deletedAt: time(),
    createdAt: createdAt(),
  },
  (table) => [index("accounts_user").on(table.userId)],
);

export const categories = sqliteTable(
  "categories",
  {
    id: id(),
    userId: userId(),
    kind: text({ enum: CATEGORY_KINDS }).notNull(),
    name: text().notNull(),
    icon: text().notNull(),
    color: text().notNull(),
    /** Every user starts with these. They cannot be edited or removed. */
    isDefault: integer({ mode: "boolean" }).notNull().default(false),
    /** Set on a remove. The row stays, because old transactions still point to it until they are loaded. */
    deletedAt: time(),
    createdAt: createdAt(),
  },
  (table) => [
    // A removed category does not hold its name.
    uniqueIndex("categories_user_kind_name")
      .on(table.userId, table.kind, sql`lower(${table.name})`)
      .where(sql`${table.deletedAt} is null`),
  ],
);

/** One uploaded image. A slip in review has no transaction until the user confirms it. */
export const slips = sqliteTable(
  "slips",
  {
    id: id(),
    userId: userId(),
    imageKey: text().notNull(),
    imageType: text().notNull(),
    imageHash: text().notNull(),
    status: text({ enum: SLIP_STATUSES }).notNull(),
    /** What the AI read. null when it could not, and after the user confirmed the slip. */
    reading: text({ mode: "json" }).$type<SlipReading>(),
    createdAt: createdAt(),
  },
  (table) => [
    uniqueIndex("slips_user_hash").on(table.userId, table.imageHash),
    index("slips_user_status").on(table.userId, table.status, table.createdAt),
  ],
);

export const transactions = sqliteTable(
  "transactions",
  {
    id: id(),
    userId: userId(),
    type: text({ enum: TRANSACTION_TYPES }).notNull(),
    /** Always positive. The type decides the sign. */
    amountSatang: integer().notNull(),
    feeSatang: integer().notNull().default(0),
    /** null for transfers. */
    categoryId: text().references(() => categories.id),
    /** null means cash. */
    accountId: text().references(() => accounts.id),
    counterparty: text().notNull(),
    memo: text(),
    slipDate: time().notNull(),
    /** null when there is no image. */
    slipId: text().references(() => slips.id),
    createdAt: createdAt(),
    updatedAt: createdAt(),
  },
  (table) => [
    uniqueIndex("transactions_slip").on(table.slipId),
    index("transactions_user_date").on(table.userId, table.slipDate, table.id),
    index("transactions_user_category_date").on(table.userId, table.categoryId, table.slipDate),
    check("transactions_amount", sql`${table.amountSatang} > 0 AND ${table.feeSatang} >= 0`),
    check("transactions_category", sql`(${table.type} = 'transfer') = (${table.categoryId} IS NULL)`),
  ],
);

export const budgets = sqliteTable(
  "budgets",
  {
    userId: userId(),
    /** `2026-12`. It stays in use until a later month has its own. */
    month: text().notNull(),
    amountSatang: integer().notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.month] })],
);

export const categoryBudgets = sqliteTable(
  "category_budgets",
  {
    userId: userId(),
    month: text().notNull(),
    categoryId: text()
      .notNull()
      .references(() => categories.id),
    amountSatang: integer().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.month, table.categoryId] }),
    foreignKey({ columns: [table.userId, table.month], foreignColumns: [budgets.userId, budgets.month] }).onDelete(
      "cascade",
    ),
  ],
);

/** Who the user often pays or gets money from, and the category it always belongs to. */
export const payees = sqliteTable(
  "payees",
  {
    id: id(),
    userId: userId(),
    name: text().notNull(),
    /** Only the digits a slip shows. null when the name is enough. */
    accountMasked: text(),
    categoryId: text()
      .notNull()
      .references(() => categories.id),
    /** Same as the category's, which never changes. One person can be both income and expense. */
    kind: text({ enum: CATEGORY_KINDS }).notNull(),
    createdAt: createdAt(),
  },
  (table) => [uniqueIndex("payees_user_kind_name").on(table.userId, table.kind, sql`lower(${table.name})`)],
);

/** Lets the iOS Shortcut or a widget in without a login. Removing the row ends its access. */
export const apiTokens = sqliteTable(
  "api_tokens",
  {
    id: id(),
    userId: userId(),
    /** The device, in the words of the user. */
    name: text().notNull(),
    /** Only the hash. The token itself is shown once. */
    tokenHash: text().notNull().unique(),
    scope: text({ enum: TOKEN_SCOPES }).notNull(),
    lastUsedAt: time(),
    createdAt: createdAt(),
  },
  (table) => [index("api_tokens_user").on(table.userId)],
);
