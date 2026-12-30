import type { Budget } from "@/features/budgets/types";
import type { PeriodTotals } from "@/features/analytics/types";
import type { Slip } from "@/features/slips/types";
import type { TransactionPage } from "@/features/transactions/types";
import type { Transaction } from "@/utils/transactions";
import { imageUrl, request } from "@/api/request";
import { nameBar } from "@/features/analytics/bars";
import type * as sample from "@/mock/server";

/** The real API. The types make sure it answers the same as the sample data. */

const withImage = (item: Transaction): Transaction => ({
  ...item,
  slipImageUrl: item.slipImageUrl && imageUrl(item.slipImageUrl),
});

export const transactions: typeof sample.transactions = {
  list: async ({ categoryIds, ...filters }, cursor, limit) => {
    const query = { ...filters, categoryIds: categoryIds?.join(","), cursor, limit };
    const page = await request<TransactionPage>("/transactions", { query });
    return { ...page, items: page.items.map(withImage) };
  },
  get: async (id) => withImage(await request(`/transactions/${id}`)),
  create: async (input, image = null) => {
    const created = await request<Transaction>("/transactions", { method: "POST", body: input });
    if (!image) return withImage(created);
    try {
      return withImage(await request(`/transactions/${created.id}/image`, { method: "PUT", body: image }));
    } catch (error) {
      // The user sees an error and saves again. Without this there would be two of them.
      await request(`/transactions/${created.id}`, { method: "DELETE" }).catch(() => {});
      throw error;
    }
  },
  update: async (id, input) => withImage(await request(`/transactions/${id}`, { method: "PATCH", body: input })),
  remove: (id) => request(`/transactions/${id}`, { method: "DELETE" }),
};

export const categories: typeof sample.categories = {
  list: () => request("/categories"),
  create: (input) => request("/categories", { method: "POST", body: input }),
  update: (id, input) => request(`/categories/${id}`, { method: "PATCH", body: input }),
};

export const budgets: typeof sample.budgets = {
  get: async (month) => (await request<{ budget: Budget | null }>(`/budgets/${month}`)).budget,
  put: async ({ month, ...body }) => (await request<{ budget: Budget }>(`/budgets/${month}`, { method: "PUT", body })).budget,
};

type UnnamedBars = Omit<PeriodTotals, "bars"> & { bars: Parameters<typeof nameBar>[1][] };

export const analytics: typeof sample.analytics = {
  month: (month) => request(`/analytics/months/${month}`),
  period: async (period) => {
    const totals = await request<UnnamedBars>("/analytics", { query: { period } });
    const now = new Date();
    return { ...totals, bars: totals.bars.map((bar) => nameBar(period, bar, now)) };
  },
};

export const accounts: typeof sample.accounts = {
  list: () => request("/accounts"),
  create: (input) => request("/accounts", { method: "POST", body: input }),
  update: (id, input) => request(`/accounts/${id}`, { method: "PATCH", body: input }),
  remove: (id) => request(`/accounts/${id}`, { method: "DELETE" }),
};

export const payees: typeof sample.payees = {
  list: () => request("/payees"),
  create: (input) => request("/payees", { method: "POST", body: input }),
  update: (id, input) => request(`/payees/${id}`, { method: "PATCH", body: input }),
  remove: (id) => request(`/payees/${id}`, { method: "DELETE" }),
};

export const slips: typeof sample.slips = {
  needsReview: async () => {
    const items = await request<Slip[]>("/slips", { query: { status: "needs_review" } });
    return items.map((slip) => ({ ...slip, imageUrl: imageUrl(slip.imageUrl) }));
  },
  upload: (file) => request("/slips", { method: "POST", body: file }),
  confirm: async (id, input) => withImage(await request(`/slips/${id}/confirm`, { method: "POST", body: input })),
};

export const user: Pick<typeof sample.user, "get"> = { get: () => request("/me") };
