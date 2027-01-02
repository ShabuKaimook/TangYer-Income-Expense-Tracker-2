import { KeyRound, Plus } from "lucide-react";
import { useRef, useState } from "react";
import { SectionLabel } from "@/components/shared/page";
import { StateMessage } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmSheet } from "@/features/settings/confirm-sheet";
import { LoadError } from "@/features/settings/messages";
import { RowSkeleton } from "@/features/settings/row-skeleton";
import { SettingsSubPage } from "@/features/settings/sub-page";
import { CreateTokenSheet } from "@/features/tokens/create-token-sheet";
import { useRevokeToken, useTokens } from "@/features/tokens/queries";
import { SetupSteps } from "@/features/tokens/setup-steps";
import { ShortcutAddress } from "@/features/tokens/shortcut-address";
import { ShortcutGuide } from "@/features/tokens/shortcut-guide";
import { TokenRow } from "@/features/tokens/token-row";
import { WidgetColor } from "@/features/tokens/widget-color";
import { WidgetGuide } from "@/features/tokens/widget-guide";
import { WidgetNotification } from "@/features/tokens/widget-notification";
import { WidgetScript } from "@/features/tokens/widget-script";
import type { Token, TokenScope } from "@/features/tokens/types";
import { text } from "@/utils/text";

const t = text.settingsPage.tokens;

/** The Shortcut page (upload) and the widget page (read) differ in their words. Each has its own thing to copy. */
export const ConnectionPage = ({ scope }: { scope: TokenScope }) => {
  const words = t[scope];
  const tokens = useTokens();
  const revoke = useRevokeToken();
  const createButton = useRef<HTMLButtonElement>(null);
  const [creating, setCreating] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [target, setTarget] = useState<Token>();
  const now = new Date();
  const own = tokens.data?.filter((token) => token.scope === scope);

  const askRevoke = (token: Token) => {
    revoke.reset();
    setTarget(token);
    setRevoking(true);
  };

  return (
    <SettingsSubPage title={words.title}>
      <p className="px-1 text-muted-foreground">{words.intro}</p>
      <section className="flex flex-col">
        <SectionLabel>{t.list}</SectionLabel>
        {own ? (
          <Card>
            {own.length === 0 ? (
              <StateMessage icon={KeyRound} title={t.emptyTitle} description={words.emptyDescription} />
            ) : (
              <ul className="divide-y">
                {own.map((token) => (
                  <TokenRow key={token.id} token={token} now={now} onRevoke={() => askRevoke(token)} />
                ))}
              </ul>
            )}
          </Card>
        ) : tokens.isError ? (
          <LoadError onRetry={() => void tokens.refetch()} retrying={tokens.isFetching} />
        ) : (
          <RowSkeleton rows={1} lines={3} />
        )}
        <Button ref={createButton} block className="mt-4" onClick={() => setCreating(true)}>
          <Plus />
          {t.create}
        </Button>
      </section>
      {scope === "read" && <WidgetColor />}
      {scope === "read" ? <WidgetScript /> : <ShortcutAddress />}
      <SetupSteps steps={words.steps}>{scope === "read" ? <WidgetGuide /> : <ShortcutGuide />}</SetupSteps>
      {scope === "read" && <WidgetNotification />}

      <CreateTokenSheet open={creating} onOpenChange={setCreating} scope={scope} />
      <ConfirmSheet
        open={revoking}
        onOpenChange={setRevoking}
        title={t.revokeTitle}
        description={words.revokeDescription(target?.name ?? "")}
        action={t.revokeAction}
        pending={revoke.isPending}
        error={revoke.isError ? t.revokeFailed : undefined}
        focusAfter={createButton}
        onConfirm={() => target && revoke.mutate(target.id, { onSuccess: () => setRevoking(false) })}
      />
    </SettingsSubPage>
  );
};
