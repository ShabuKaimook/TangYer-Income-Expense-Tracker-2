import { Guide } from "@/components/shared/guide";
import { FullGuide } from "@/features/tokens/full-guide";
import { text } from "@/utils/text";

const t = text.settingsPage.tokens.upload;

export const ShortcutGuide = () => (
  <FullGuide show={t.guideShow}>
    <Guide mark={1} {...t.guide.create} />
    <Guide mark={2} {...t.guide.actions} />
    <Guide mark={3} {...t.guide.request} />
    <Guide mark={4} {...t.guide.use} />
    <Guide mark={5} {...t.guide.automatic} />
  </FullGuide>
);
