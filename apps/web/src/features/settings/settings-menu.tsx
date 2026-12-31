import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { BookOpen, KeyRound, Landmark, LayoutGrid, LogOut, Store, Tag, Upload } from "lucide-react";
import type { ReactNode } from "react";
import { Page, PageHeader, SectionLabel } from "@/components/shared/page";
import { SettingsRow } from "@/components/shared/settings-row";
import { Card } from "@/components/ui/card";
import { useAccounts } from "@/features/accounts/queries";
import type { Account } from "@/features/accounts/types";
import { useCategories } from "@/features/categories/queries";
import { usePayees } from "@/features/payees/queries";
import { clearUserData, useSignOut } from "@/features/login/queries";
import { LoadError, SaveError } from "@/features/settings/messages";
import { RowSkeleton } from "@/features/settings/row-skeleton";
import { connectionDetail } from "@/features/tokens/last-use";
import { useTokens } from "@/features/tokens/queries";
import { useUser } from "@/features/user/queries";
import type { Category } from "@/utils/categories";
import { text } from "@/utils/text";

const t = text.settingsPage;

const accountsDetail = (accounts: Account[]) =>
  accounts.length === 0
    ? t.accountsNone
    : t.accountsCount(accounts.length, [...new Set(accounts.map(({ bank }) => bank))].join(", "));

const categoriesDetail = (categories: Category[]) => {
  const expense = categories.filter(({ kind }) => kind === "expense").length;
  return t.categoriesCount(expense, categories.length - expense);
};

const Group = ({ title, loading, children }: { title: string; loading: boolean; children: ReactNode }) => {
  return (
    <section>
      <SectionLabel>{title}</SectionLabel>
      {loading ? <RowSkeleton /> : <Card className="divide-y overflow-hidden">{children}</Card>}
    </section>
  );
};

export const SettingsMenu = () => {
  const navigate = useNavigate();
  const accounts = useAccounts();
  const categories = useCategories();
  const payees = usePayees();
  const tokens = useTokens();
  const user = useUser();
  const client = useQueryClient();
  const signOut = useSignOut();

  const leave = async () => {
    // First to the login page, so no page asks for the data that is removed here.
    client.removeQueries({ queryKey: ["user"] });
    await navigate({ to: "/login", search: {}, replace: true });
    clearUserData(client);
  };

  const failed = [accounts, categories, payees, tokens, user].filter(({ data, isError }) => isError && !data);
  const now = new Date();

  return (
    <Page band="sm">
      <div className="flex w-full max-w-2xl flex-col gap-5">
        <PageHeader title={t.title} />
        {failed.length > 0 && (
          <LoadError
            onRetry={() => failed.forEach(({ refetch }) => void refetch())}
            retrying={failed.some(({ isFetching }) => isFetching)}
          />
        )}

        {/* The rows still work when their details fail to load. */}
        <Group title={t.money} loading={accounts.isPending || categories.isPending || payees.isPending}>
          <SettingsRow
            icon={Landmark}
            label={t.accountsRow}
            detail={accounts.data ? accountsDetail(accounts.data) : t.detailFailed}
            onClick={() => navigate({ to: "/settings/accounts" })}
          />
          <SettingsRow
            icon={Tag}
            label={t.categoriesRow}
            detail={categories.data ? categoriesDetail(categories.data) : t.detailFailed}
            onClick={() => navigate({ to: "/settings/categories" })}
          />
          <SettingsRow
            icon={Store}
            label={t.payees.title}
            detail={payees.data ? t.payees.count(payees.data.length) : t.detailFailed}
            onClick={() => navigate({ to: "/settings/payees" })}
          />
        </Group>

        <Group title={t.iphone} loading={tokens.isPending}>
          <SettingsRow
            icon={Upload}
            label={t.tokens.upload.title}
            detail={tokens.data ? connectionDetail(tokens.data, "upload", now) : t.detailFailed}
            onClick={() => navigate({ to: "/settings/shortcut" })}
          />
          <SettingsRow
            icon={LayoutGrid}
            label={t.tokens.read.title}
            detail={tokens.data ? connectionDetail(tokens.data, "read", now) : t.detailFailed}
            onClick={() => navigate({ to: "/settings/widget" })}
          />
        </Group>

        <Group title={t.help} loading={false}>
          <SettingsRow
            icon={BookOpen}
            label={text.tutorialPage.title}
            detail={text.tutorialPage.detail}
            onClick={() => navigate({ to: "/settings/tutorial" })}
          />
        </Group>

        <Group title={t.account} loading={user.isPending}>
          <SettingsRow
            icon={KeyRound}
            label={t.user.title}
            detail={user.data?.email ?? t.detailFailed}
            onClick={() => navigate({ to: "/settings/account" })}
          />
          <SettingsRow icon={LogOut} label={t.signOut} destructive onClick={() => {
              if (!signOut.isPending) signOut.mutate(undefined, { onSuccess: leave });
            }}
          />
        </Group>
        {signOut.isError && <SaveError>{t.signOutFailed}</SaveError>}
      </div>
    </Page>
  );
};
