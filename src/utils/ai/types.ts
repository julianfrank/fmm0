/** AI provider identifiers. */
export type AiProvider = "openrouter" | "nvidia";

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
  nvidia: "Nvidia.build",
};

export const DEFAULT_OPENROUTER_MODEL = "openrouter/free";
export const DEFAULT_NVIDIA_MODEL = "nvidia/llama-3.1-70b";
