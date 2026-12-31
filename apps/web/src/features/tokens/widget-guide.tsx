import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import { Guide } from "@/components/shared/guide";
import { Button } from "@/components/ui/button";
import addImage from "@/features/tokens/images/scriptable-add.webp";
import connectImage from "@/features/tokens/images/scriptable-connect.webp";
import nameImage from "@/features/tokens/images/scriptable-name.webp";
import pasteImage from "@/features/tokens/images/scriptable-paste.webp";
import previewImage from "@/features/tokens/images/scriptable-preview.webp";
import runImage from "@/features/tokens/images/scriptable-run.webp";
import { text } from "@/utils/text";

const t = text.settingsPage.tokens.read;

/** A button that shows every step with pictures. */
export const WidgetGuide = () => {
  const [open, setOpen] = useState(false);
  const id = useId();

  return (
    <>
      <Button variant="outline" block aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        {open ? t.guideHide : t.guideShow}
        <ChevronDown aria-hidden className={open ? "rotate-180" : undefined} />
      </Button>
      {/* As wide as the card, so the pictures can slide to its edges. */}
      <ol id={id} hidden={!open} className="-mx-4 -mb-4 divide-y border-t">
        <Guide mark={1} {...t.guide.script} images={[addImage, nameImage, pasteImage, runImage]} />
        <Guide mark={2} {...t.guide.connect} images={[connectImage, previewImage]} />
        <Guide mark={3} {...t.guide.home} />
      </ol>
    </>
  );
};
