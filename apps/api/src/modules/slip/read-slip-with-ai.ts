import { AI_MAX_TRIES, AI_TIMEOUT_MS } from "@/constants/ai";
import { env } from "@/env";
import { type CategoryChoices, createPrompt, readAnswer } from "@/modules/slip/ai-answer";
import type { SlipImage, SlipReading } from "@/modules/slip/slip-reading";

/** The message is logged, so it never holds what the AI answered. */
const failed = (reason: string) => new Error(`The AI could not read a slip: ${reason}`);

/** 429 is too many requests for a free plan. 5xx is a problem on their side. Both can work a moment later. */
const canTryAgain = (status: number) => status === 429 || status >= 500;

/** Only the short code, such as `invalid_api_key`. The full error can hold what the AI wrote. */
const errorCodeOf = async (response: Response) => {
  const body = (await response.json().catch(() => null)) as { error?: { code?: unknown } } | null;
  const code = body?.error?.code;
  return typeof code === "string" && /^[a-z_]{1,50}$/.test(code) ? ` ${code}` : "";
};

const parseAnswer = (content: unknown) => {
  // Some models write ```json around it.
  const json = String(content ?? "").match(/\{[\s\S]*\}/)?.[0];
  try {
    return JSON.parse(json ?? "") as unknown;
  } catch {
    throw failed("the answer is not JSON");
  }
};

const createBody = ({ bytes, type }: SlipImage, categories: CategoryChoices) =>
  JSON.stringify({
    model: env.aiModel,
    temperature: 0,
    max_completion_tokens: 1000,
    response_format: { type: "json_object" },
    // These models think first by default. Copying text does not need it, and it uses up the free limit.
    ...(env.aiModel.includes("qwen3") && { reasoning_effort: "none" }),
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: createPrompt(categories) },
          { type: "image_url", image_url: { url: `data:${type};base64,${Buffer.from(bytes).toString("base64")}` } },
        ],
      },
    ],
  });

/** Sends the image to the AI, and tries again when it is busy. */
const ask = async (image: SlipImage, categories: CategoryChoices) => {
  const url = `${env.aiBaseUrl.replace(/\/+$/, "")}/chat/completions`;
  const deadline = Date.now() + AI_TIMEOUT_MS;
  const request = {
    method: "POST",
    headers: { authorization: `Bearer ${env.aiApiKey}`, "content-type": "application/json" },
    body: createBody(image, categories),
    signal: AbortSignal.timeout(AI_TIMEOUT_MS),
  };
  for (let tries = 1; ; tries++) {
    const response = await fetch(url, request);
    if (response.ok) return (await response.json()) as { choices?: { message?: { content?: unknown } }[] };
    const waitMs = (Number(response.headers.get("retry-after")) || tries) * 1000;
    if (!canTryAgain(response.status) || tries === AI_MAX_TRIES || Date.now() + waitMs >= deadline)
      throw failed(`status ${response.status}${await errorCodeOf(response)}`);
    await Bun.sleep(waitMs);
  }
};

/**
 * Reads one slip. null when the image is not a slip.
 * Works with Groq, Gemini, OpenRouter and every other service that has an OpenAI style API.
 */
export const readSlipWithAi = async (image: SlipImage, categories: CategoryChoices): Promise<SlipReading | null> => {
  // AI services do not accept this iPhone photo format. Screenshots are PNG, so slips are rarely HEIC.
  if (image.type === "image/heic") throw failed("HEIC photos are not supported");
  const answer = await ask(image, categories);
  return readAnswer(parseAnswer(answer.choices?.[0]?.message?.content), new Date(), categories);
};
