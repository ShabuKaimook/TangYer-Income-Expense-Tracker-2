import { Landmark, Plus } from "lucide-react";
import { useRef, useState } from "react";
import { StateMessage } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AccountRow } from "@/features/accounts/account-row";
import { AccountSheet } from "@/features/accounts/account-sheet";
import { useAccounts, useBanks, useDeleteAccount, useSaveAccount } from "@/features/accounts/queries";
import type { Account } from "@/features/accounts/types";
import { ConfirmSheet } from "@/features/settings/confirm-sheet";
import { LoadError } from "@/features/settings/messages";
import { RowSkeleton } from "@/features/settings/row-skeleton";
import { SettingsSubPage } from "@/features/settings/sub-page";
import { text } from "@/utils/text";

const t = text.settingsPage.accounts;

export const AccountsPage = () => {
  const accounts = useAccounts();
  const banks = useBanks();
  const save = useSaveAccount();
  const remove = useDeleteAccount();
  const addButton = useRef<HTMLButtonElement>(null);
  const [sheet, setSheet] = useState<"form" | "delete" | null>(null);
  // Stays set while a sheet slides away, so its text does not change on the way out.
  const [target, setTarget] = useState<Account>();

  const showForm = (account?: Account) => {
    save.reset();
    setTarget(account);
    setSheet("form");
  };
  const askDelete = (account: Account) => {
    remove.reset();
    setTarget(account);
    setSheet("delete");
  };
  const close = () => setSheet(null);
  const failed = [accounts, banks].filter(({ data, isError }) => isError && !data);

  return (
    <SettingsSubPage
      title={t.title}
      action={
        <Button ref={addButton} size="sm" disabled={!banks.data} onClick={() => showForm()}>
          <Plus />
          {t.add}
        </Button>
      }
    >
      <p className="px-1 text-muted-foreground">{t.intro}</p>
      {accounts.data && banks.data ? (
        <Card>
          {accounts.data.length === 0 ? (
            <StateMessage icon={Landmark} title={t.emptyTitle} description={t.emptyDescription} />
          ) : (
            <ul className="divide-y">
              {accounts.data.map((account) => (
                <AccountRow
                  key={account.id}
                  account={account}
                  banks={banks.data}
                  onEdit={() => showForm(account)}
                  onDelete={() => askDelete(account)}
                />
              ))}
            </ul>
          )}
        </Card>
      ) : failed.length > 0 ? (
        <LoadError
          onRetry={() => failed.forEach(({ refetch }) => void refetch())}
          retrying={failed.some(({ isFetching }) => isFetching)}
        />
      ) : (
        <RowSkeleton lines={3} />
      )}

      <AccountSheet
        open={sheet === "form"}
        onOpenChange={close}
        account={target}
        banks={banks.data ?? []}
        saving={save.isPending}
        failed={save.isError}
        onSave={(values) => save.mutate({ id: target?.id, values }, { onSuccess: close })}
      />
      <ConfirmSheet
        open={sheet === "delete"}
        onOpenChange={close}
        title={t.deleteTitle}
        description={t.deleteDescription(target?.accountName ?? "")}
        action={t.deleteAction}
        pending={remove.isPending}
        error={remove.isError ? t.deleteFailed : undefined}
        focusAfter={addButton}
        onConfirm={() => target && remove.mutate(target.id, { onSuccess: close })}
      />
    </SettingsSubPage>
  );
};
