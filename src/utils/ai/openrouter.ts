import type { ChatTurn } from "../coach/types";
import { askAI } from "../coach/ai/ask";
import type { ProviderConfig } from "./types";

/** OpenRouter call route: delegates to the existing SDK-backed askAI. */
export function askOpenRouter(
  config: ProviderConfig,
  history: ChatTurn[],
  question: string,
): Promise<string> {
  return askAI(config.apiKey, history, question, config.model);
}
