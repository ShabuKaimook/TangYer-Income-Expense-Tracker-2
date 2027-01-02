import { useId } from "react";
import { ColorPicker } from "@/components/shared/color-picker";
import { SectionLabel } from "@/components/shared/page";
import { Card } from "@/components/ui/card";
import { LoadError, SaveError } from "@/features/settings/messages";
import { RowSkeleton } from "@/features/settings/row-skeleton";
import { useSetWidgetColor, useWidgetColor } from "@/features/user/queries";
import { text } from "@/utils/text";
import { widgetColorKeys, widgetColors } from "@/utils/widget-colors";

const t = text.settingsPage.tokens.read;

/** Saved as soon as a color is tapped. The widgets get it the next time they load. */
export const WidgetColor = () => {
  const color = useWidgetColor();
  const save = useSetWidgetColor();
  const label = useId();

  return (
    <section>
      <SectionLabel>{t.color}</SectionLabel>
      {color.data ? (
        <Card className="flex flex-col gap-3 p-4">
          <p id={label} className="text-muted-foreground">
            {t.colorHelp}
          </p>
          <ColorPicker
            colors={widgetColorKeys}
            looks={widgetColors}
            value={save.isPending ? save.variables : color.data}
            onChange={(next) => save.mutate(next)}
            labelledBy={label}
            disabled={save.isPending}
          />
          {save.isError && <SaveError>{t.colorFailed}</SaveError>}
        </Card>
      ) : color.isError ? (
        <LoadError onRetry={() => void color.refetch()} retrying={color.isFetching} />
      ) : (
        <RowSkeleton rows={1} lines={2} />
      )}
    </section>
  );
};
