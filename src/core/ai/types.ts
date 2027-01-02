/** AI provider identifiers. */
export type AiProvider = "openrouter" | "browser-ai";

/** One resolved provider configuration (key + model). */
export interface ProviderConfig {
  provider: AiProvider;
  apiKey: string;
  model: string;
}

/** Primary + fallback providers resolved from FinancialData. */
export interface ResolvedProviders {
  primary: ProviderConfig | null;
  fallback: ProviderConfig | null;
}

/** Result of a chat request after automatic failover. */
export interface AiChatResult {
  text: string;
  provider: AiProvider;
  model: string;
  /** True when the primary provider failed and the fallback answered. */
  wasFallback: boolean;
}

export const PROVIDER_LABELS: Record<AiProvider, string> = {
  openrouter: "OpenRouter",
  "browser-ai": "Chrome AI (Prompt API)",
};

/** Compact labels for tight UI (header indicator, badges). */
export const PROVIDER_SHORT_LABELS: Record<AiProvider, string> = {
  openrouter: "OpenRouter",
  "browser-ai": "Browser AI",
};

/** Compact emoji for tight UI (header indicator). */
export const PROVIDER_EMOJI: Record<AiProvider, string> = {
  openrouter: "☁️",
  "browser-ai": "🤖",
};

export const DEFAULT_OPENROUTER_MODEL = "openrouter/free";
