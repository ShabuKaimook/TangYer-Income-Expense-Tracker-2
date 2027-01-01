import { Guide } from "@/components/shared/guide";
import { FullGuide } from "@/features/tokens/full-guide";
import addImage from "@/features/tokens/images/scriptable-add.webp";
import connectImage from "@/features/tokens/images/scriptable-connect.webp";
import nameImage from "@/features/tokens/images/scriptable-name.webp";
import pasteImage from "@/features/tokens/images/scriptable-paste.webp";
import previewImage from "@/features/tokens/images/scriptable-preview.webp";
import runImage from "@/features/tokens/images/scriptable-run.webp";
import { text } from "@/utils/text";

const t = text.settingsPage.tokens.read;

export const WidgetGuide = () => (
  <FullGuide show={t.guideShow}>
    <Guide mark={1} {...t.guide.script} images={[addImage, nameImage, pasteImage, runImage]} />
    <Guide mark={2} {...t.guide.connect} images={[connectImage, previewImage]} />
    <Guide mark={3} {...t.guide.home} />
  </FullGuide>
);
