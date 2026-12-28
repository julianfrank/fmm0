import type { FinancialData } from "../../types";
import type { ChatTurn } from "../coach/types";
import { PROVIDER_LABELS, type AiChatResult, type AiProvider, type ProviderConfig } from "./types";
import { resolveProviders } from "./resolve";
import { askOpenRouter } from "./openrouter";
import { askNvidia } from "./nvidia";

export interface ChatWithFallbackOptions {
  history: ChatTurn[];
  question: string;
  /** Invoked when the request moves from one provider to the next. */
  onProviderSwitch?: (from: AiProvider, to: AiProvider) => void;
}

async function askProvider(
  config: ProviderConfig,
  history: ChatTurn[],
  question: string,
): Promise<string> {
  if (config.provider === "nvidia") {
    return askNvidia(config, history, question);
  }
  return askOpenRouter(config, history, question);
}

/**
 * Run one chat request with automatic failover: try the primary provider,
 * and if it fails for any reason, try the fallback. The promise only
 * rejects when EVERY provider fails.
 */
export async function chatWithFallback(
  data: FinancialData,
  opts: ChatWithFallbackOptions,
): Promise<AiChatResult> {
  const { history, question, onProviderSwitch } = opts;
  const { primary, fallback } = resolveProviders(data);
  const chain: ProviderConfig[] = [];
  if (primary) chain.push(primary);
  if (fallback) chain.push(fallback);
  if (chain.length === 0) {
    throw new Error("No AI provider configured. Add a key in Settings.");
  }

  const errors: string[] = [];
  for (let i = 0; i < chain.length; i++) {
    if (i > 0 && onProviderSwitch) {
      onProviderSwitch(chain[i - 1].provider, chain[i].provider);
    }
    const config = chain[i];
    try {
      const text = await askProvider(config, history, question);
      return { text, provider: config.provider, model: config.model, wasFallback: i > 0 };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[AI] provider ${PROVIDER_LABELS[config.provider]} failed`, {
        model: config.model,
        error: msg,
      });
      errors.push(`${PROVIDER_LABELS[config.provider]}: ${msg}`);
    }
  }
  throw new Error(`All AI providers failed (${errors.join("; ")})`);
}

/** Validate a single provider config with a tiny smoke-test prompt. */
export async function testProviderConfig(config: ProviderConfig): Promise<void> {
  if (!config.apiKey.trim()) throw new Error("Enter an API key first.");
  if (!config.model.trim()) throw new Error("Choose a model first.");
  await askProvider(config, [], "Reply with the single word: ready");
}
