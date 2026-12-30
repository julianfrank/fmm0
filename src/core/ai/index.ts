// src/utils/ai — AI provider abstraction with OpenRouter + Browser AI (Prompt API).
// Exposes provider resolution from FinancialData and failover chat calls.

export type { AiProvider, ProviderConfig, ResolvedProviders, AiChatResult } from "./types";

export { PROVIDER_LABELS, DEFAULT_OPENROUTER_MODEL } from "./types";
export { resolveProviders, getActiveProvider, isAnyProviderConfigured } from "./resolve";
export { chatWithFallback, testProviderConfig } from "./chat";
