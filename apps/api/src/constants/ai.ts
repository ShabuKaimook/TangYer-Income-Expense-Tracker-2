/** Used when `AI_BASE_URL` is empty. Any service with an OpenAI style API works. Change the default here. */
export const DEFAULT_AI_BASE_URL = "https://api.groq.com/openai/v1";
/** Used when `AI_MODEL` is empty. It must be able to read images. Change the default here. */
export const DEFAULT_AI_MODEL = "qwen/qwen3.8-27b";

/** All tries together. The web app stops waiting after 60 seconds, so this must be shorter. */
export const AI_TIMEOUT_MS = 40_000;
export const AI_MAX_TRIES = 3;
