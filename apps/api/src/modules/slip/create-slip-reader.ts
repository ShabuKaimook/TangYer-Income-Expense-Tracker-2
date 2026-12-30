import { env } from "@/env";
import { createAiSlipReader } from "@/modules/slip/ai-slip-reader";
import type { SlipReader } from "@/modules/slip/slip-reader";

/** Picks how slips are read. null when nothing is set up. */
export const createSlipReader = (): SlipReader | null => {
  const { aiApiKey, aiBaseUrl, aiModel } = env;
  return aiApiKey ? createAiSlipReader({ apiKey: aiApiKey, baseUrl: aiBaseUrl, model: aiModel }) : null;
};
