import { ChevronDown } from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { text } from "@/utils/text";

const t = text.settingsPage.tokens;

/** A button that shows every step. `children` are `Guide`s. */
export const FullGuide = ({ show, children }: { show: string; children: ReactNode }) => {
  const [open, setOpen] = useState(false);
  const id = useId();

  return (
    <>
      <Button variant="outline" block aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        {open ? t.guideHide : show}
        <ChevronDown aria-hidden className={open ? "rotate-180" : undefined} />
      </Button>
      {/* As wide as the card, so pictures can slide to its edges. */}
      <ol id={id} hidden={!open} className="-mx-4 -mb-4 divide-y border-t">
        {children}
      </ol>
    </>
  );
};
