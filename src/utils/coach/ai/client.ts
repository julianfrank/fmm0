import { OpenRouter } from "@openrouter/sdk";

export const AI_LOG = "[AI:coach]";
export const AI_TIMEOUT_MS = 25000;
export const DEFAULT_AI_MODEL = "openrouter/free";

/** Single place to construct the SDK client (and later swap transport/mocks). */
export function createAIClient(key: string): OpenRouter {
  return new OpenRouter({ apiKey: key });
}
