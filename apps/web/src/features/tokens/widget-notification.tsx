import { useMutation } from "@tanstack/react-query";
import { SectionLabel } from "@/components/shared/page";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SaveError, SaveSuccess } from "@/features/settings/messages";
import { canNotify, notify } from "@/utils/notify";
import { text } from "@/utils/text";

const t = text.settingsPage.tokens.read.notification;

/** A test: can a Shortcut start from a notification of this app? If so, a new transaction can refresh the widgets. */
export const WidgetNotification = () => {
  const test = useMutation({ mutationFn: () => notify(t.title, t.body) });

  return (
    <section>
      <SectionLabel>{t.label}</SectionLabel>
      <Card className="flex flex-col gap-3 p-4">
        <p className="text-muted-foreground">{canNotify() ? t.help : t.needsHomeScreen}</p>
        {canNotify() && (
          <Button variant="outline" block onClick={() => test.mutate()} loading={test.isPending}>
            {t.send}
          </Button>
        )}
        {test.data === "shown" && <SaveSuccess>{t.sent}</SaveSuccess>}
        {test.data === "denied" && <SaveError>{t.denied}</SaveError>}
        {test.isError && <SaveError>{t.failed}</SaveError>}
      </Card>
    </section>
  );
};
