import { CopyCard } from "@/features/tokens/copy-card";
import { apiAddress } from "@/features/tokens/api-address";
import { text } from "@/utils/text";
import source from "../../../../../scriptable/tangyer-widget.js?raw";

const t = text.settingsPage.tokens.read;

/** The address of this app is already filled in, so people only paste their code. */
const createScript = () => {
  const address = apiAddress().replace(/\/api$/, "");
  return source.replace('DEFAULT_ADDRESS = ""', `DEFAULT_ADDRESS = ${JSON.stringify(address)}`);
};

export const WidgetScript = () => (
  <CopyCard title={t.script} help={t.scriptHelp} value={createScript()} action={t.scriptCopy} />
);
