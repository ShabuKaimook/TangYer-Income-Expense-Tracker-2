import { apiAddress } from "@/features/tokens/api-address";
import { CopyCard } from "@/features/tokens/copy-card";
import { text } from "@/utils/text";

const t = text.settingsPage.tokens.upload;

export const ShortcutAddress = () => (
  <CopyCard title={t.address} help={t.addressHelp} value={`${apiAddress()}/shortcut/slips`} action={t.addressCopy} />
);
