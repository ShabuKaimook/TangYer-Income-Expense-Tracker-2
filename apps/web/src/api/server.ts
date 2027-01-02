import { api } from "@/api/axios";
import { env } from "@/env";
import type { Account, Bank } from "@/features/accounts/types";
import { nameBar } from "@/features/analytics/bars";
import type { MonthTotals, PeriodTotals } from "@/features/analytics/types";
import type { Budget } from "@/features/budgets/types";
import type { LoginMethod } from "@/features/login/types";
import type { Payee } from "@/features/payees/types";
import type { Slip, UploadedSlip } from "@/features/slips/types";
import type { NewToken, Token } from "@/features/tokens/types";
import type { TransactionPage } from "@/features/transactions/types";
import type { User } from "@/features/user/types";
import type * as sample from "@/mock/server";
import type { ListedCategory } from "@/utils/categories";
import { shrinkImage } from "@/utils/shrink-image";
import type { Transaction } from "@/utils/transactions";
import type { WidgetColorKey } from "@/utils/widget-colors";

/** The real API. The types make sure it answers the same as the sample data. */

/** The API answers with `/api/slips/…`. This makes it work when the API is on another address too. */
const imageUrl = (path: string) => path.replace(/^\/api(?=\/)/, env.apiUrl);

const withImage = (item: Transaction): Transaction => ({
  ...item,
  slipImageUrl: item.slipImageUrl && imageUrl(item.slipImageUrl),
});

/** Axios sends it as a form, because it holds a file. */
const imageForm = async (image: File) => {
  const form = new FormData();
  form.set("image", await shrinkImage(image));
  return form;
};

export const transactions: typeof sample.transactions = {
  list: async ({ categoryIds, ...filters }, cursor, limit) => {
    const params = { ...filters, categoryIds: categoryIds?.join(",") || undefined, cursor, limit };
    const { data } = await api.get<TransactionPage>("/transactions", { params });
    return { ...data, items: data.items.map(withImage) };
  },
  get: async (id) => {
    const { data } = await api.get<Transaction>(`/transactions/${id}`);
    return withImage(data);
  },
  create: async (input, image = null) => {
    const { data: created } = await api.post<Transaction>("/transactions", input);
    if (!image) return withImage(created);
    try {
      const { data } = await api.put<Transaction>(`/transactions/${created.id}/image`, await imageForm(image));
      return withImage(data);
    } catch (error) {
      // The user sees an error and saves again. Without this there would be two of them.
      await api.delete(`/transactions/${created.id}`).catch(() => {});
      throw error;
    }
  },
  update: async (id, input) => {
    const { data } = await api.patch<Transaction>(`/transactions/${id}`, input);
    return withImage(data);
  },
  remove: async (id) => {
    await api.delete(`/transactions/${id}`);
  },
};

export const categories: typeof sample.categories = {
  list: async () => (await api.get<ListedCategory[]>("/categories")).data,
  create: async (input) => (await api.post<ListedCategory>("/categories", input)).data,
  update: async (id, input) => (await api.patch<ListedCategory>(`/categories/${id}`, input)).data,
  remove: async (id) => {
    await api.delete(`/categories/${id}`);
  },
};

export const budgets: typeof sample.budgets = {
  get: async (month) => (await api.get<{ budget: Budget | null }>(`/budgets/${month}`)).data.budget,
  put: async ({ month, ...values }) => (await api.put<{ budget: Budget }>(`/budgets/${month}`, values)).data.budget,
};

type UnnamedBars = Omit<PeriodTotals, "bars"> & { bars: Parameters<typeof nameBar>[1][] };

export const analytics: typeof sample.analytics = {
  month: async (month) => (await api.get<MonthTotals>(`/analytics/months/${month}`)).data,
  period: async (period) => {
    const { data } = await api.get<UnnamedBars>("/analytics", { params: { period } });
    const now = new Date();
    return { ...data, bars: data.bars.map((bar) => nameBar(period, bar, now)) };
  },
};

export const accounts: typeof sample.accounts = {
  list: async () => (await api.get<Account[]>("/accounts")).data,
  create: async (input) => (await api.post<Account>("/accounts", input)).data,
  update: async (id, input) => (await api.patch<Account>(`/accounts/${id}`, input)).data,
  remove: async (id) => {
    await api.delete(`/accounts/${id}`);
  },
};

export const banks: typeof sample.banks = {
  list: async () => (await api.get<Bank[]>("/banks")).data,
};

export const payees: typeof sample.payees = {
  list: async () => (await api.get<Payee[]>("/payees")).data,
  create: async (input) => (await api.post<Payee>("/payees", input)).data,
  update: async (id, input) => (await api.patch<Payee>(`/payees/${id}`, input)).data,
  remove: async (id) => {
    await api.delete(`/payees/${id}`);
  },
};

export const slips: typeof sample.slips = {
  needsReview: async () => {
    const { data } = await api.get<Slip[]>("/slips", { params: { status: "needs_review" } });
    return data.map((slip) => ({ ...slip, imageUrl: imageUrl(slip.imageUrl) }));
  },
  upload: async (file) => {
    const { data } = await api.post<UploadedSlip>("/slips", await imageForm(file));
    return data.status === "saved" ? { ...data, transaction: withImage(data.transaction) } : data;
  },
  confirm: async (id, input) => {
    const { data } = await api.post<Transaction>(`/slips/${id}/confirm`, input);
    return withImage(data);
  },
};

export const user: typeof sample.user = {
  get: async () => (await api.get<User>("/me")).data,
  widgetColor: async () => (await api.get<{ color: WidgetColorKey }>("/me/widget-color")).data.color,
  setWidgetColor: async (color) => {
    await api.put("/me/widget-color", { color });
  },
  updatePassword: async (currentPassword, newPassword) => {
    await api.post("/auth/change-password", { currentPassword, newPassword, revokeOtherSessions: true });
  },
};

export const login: typeof sample.login = {
  method: async () => (await api.get<{ method: LoginMethod }>("/auth/method")).data.method,
  signIn: async (email, password) => {
    await api.post("/auth/sign-in/email", { email, password });
  },
  googleUrl: async (callbackURL) =>
    (await api.post<{ url: string }>("/auth/sign-in/social", { provider: "google", callbackURL })).data.url,
  requestLink: async (email, name) => {
    await api.post("/auth/request-password-reset", { email, name });
  },
  setPassword: async (token, newPassword) => {
    await api.post("/auth/reset-password", { token, newPassword });
  },
  signOut: async () => {
    await api.post("/auth/sign-out", {});
  },
};

export const tokens: typeof sample.tokens = {
  list: async () => (await api.get<Token[]>("/tokens")).data,
  create: async (name, scope) => (await api.post<NewToken>("/tokens", { name, scope })).data,
  revoke: async (id) => {
    await api.delete(`/tokens/${id}`);
  },
};
