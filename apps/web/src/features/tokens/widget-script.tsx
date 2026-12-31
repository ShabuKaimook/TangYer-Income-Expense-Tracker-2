import { Check, Copy } from "lucide-react";
import { useRef, useState } from "react";
import { SectionLabel } from "@/components/shared/page";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SaveError } from "@/features/settings/messages";
import { env } from "@/env";
import { text } from "@/utils/text";
import source from "../../../../../scriptable/tangyer-widget.js?raw";

const t = text.settingsPage.tokens.read;

/** The address of this app is already filled in, so people only paste their code. */
const createScript = () => {
  const address = new URL(env.apiUrl, window.location.origin).href.replace(/\/api$/, "");
  return source.replace('DEFAULT_ADDRESS = ""', `DEFAULT_ADDRESS = ${JSON.stringify(address)}`);
};

export const WidgetScript = () => {
  const [script] = useState(createScript);
  const code = useRef<HTMLTextAreaElement>(null);
  const [copy, setCopy] = useState<"idle" | "done" | "failed">("idle");

  const copyScript = async () => {
    try {
      // Missing on pages opened over plain http, such as a phone on the home network.
      await navigator.clipboard.writeText(script);
      setCopy("done");
    } catch {
      setCopy("failed");
      requestAnimationFrame(() => code.current?.select());
    }
  };

  return (
    <section>
      <SectionLabel>{t.script}</SectionLabel>
      <Card className="flex flex-col gap-3 p-4">
        <p className="text-muted-foreground">{t.scriptHelp}</p>
        {copy === "failed" && (
          <>
            <SaveError>{t.scriptCopyFailed}</SaveError>
            <textarea
              ref={code}
              readOnly
              value={script}
              aria-label={t.script}
              className="h-32 rounded-xl bg-secondary px-4 py-3 font-mono text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </>
        )}
        <Button variant="outline" block onClick={copyScript}>
          {copy === "done" ? <Check /> : <Copy />}
          <span aria-live="polite">{copy === "done" ? t.scriptCopied : t.scriptCopy}</span>
        </Button>
      </Card>
    </section>
  );
};
