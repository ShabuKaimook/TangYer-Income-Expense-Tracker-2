import { Check, Copy } from "lucide-react";
import { useRef, useState } from "react";
import { SectionLabel } from "@/components/shared/page";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SaveError } from "@/features/settings/messages";
import { text } from "@/utils/text";

const t = text.settingsPage.tokens;

type CopyCardProps = { title: string; help: string; value: string; action: string };

/** Something to paste on the iPhone, with a copy button. */
export const CopyCard = ({ title, help, value, action }: CopyCardProps) => {
  const field = useRef<HTMLTextAreaElement>(null);
  const [copy, setCopy] = useState<"idle" | "done" | "failed">("idle");

  const copyValue = async () => {
    try {
      // Missing on pages opened over plain http, such as a phone on the home network.
      await navigator.clipboard.writeText(value);
      setCopy("done");
    } catch {
      setCopy("failed");
      requestAnimationFrame(() => field.current?.select());
    }
  };

  return (
    <section>
      <SectionLabel>{title}</SectionLabel>
      <Card className="flex flex-col gap-3 p-4">
        <p className="text-muted-foreground">{help}</p>
        {copy === "failed" && (
          <>
            <SaveError>{t.copyTextFailed}</SaveError>
            <textarea
              ref={field}
              readOnly
              value={value}
              aria-label={title}
              className="h-32 rounded-xl bg-secondary px-4 py-3 font-mono text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </>
        )}
        <Button variant="outline" block onClick={copyValue}>
          {copy === "done" ? <Check /> : <Copy />}
          <span aria-live="polite">{copy === "done" ? t.copied : action}</span>
        </Button>
      </Card>
    </section>
  );
};
