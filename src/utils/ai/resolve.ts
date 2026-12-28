import type { FinancialData } from "../../types";
import {
  DEFAULT_NVIDIA_MODEL,
  DEFAULT_OPENROUTER_MODEL,
  type AiProvider,
  type ProviderConfig,
  type ResolvedProviders,
} from "./types";

function openRouterConfig(data: FinancialData): ProviderConfig | null {
  const key = data.orKey?.trim();
  if (!key) return null;
  return {
    provider: "openrouter",
    apiKey: key,
    model: data.orModel?.trim() || DEFAULT_OPENROUTER_MODEL,
  };
}

function nvidiaConfig(data: FinancialData): ProviderConfig | null {
  const key = data.nvidiaKey?.trim();
  if (!key) return null;
  return {
    provider: "nvidia",
    apiKey: key,
    model: data.nvidiaModel?.trim() || DEFAULT_NVIDIA_MODEL,
  };
}

/**
 * Resolve the primary and fallback providers from the saved fields.
 * - Explicit `primaryProvider` wins when that provider is configured.
 * - With only one provider configured, it is primary and there is no fallback.
 * - With two providers and no selection, OpenRouter is primary.
 */
export function resolveProviders(data: FinancialData): ResolvedProviders {
  const openrouter = openRouterConfig(data);
  const nvidia = nvidiaConfig(data);
  if (!openrouter && !nvidia) return { primary: null, fallback: null };

  let primary: ProviderConfig | null = null;
  if (data.primaryProvider === "openrouter" && openrouter) primary = openrouter;
  else if (data.primaryProvider === "nvidia" && nvidia) primary = nvidia;
  else primary = openrouter ?? nvidia;

  const fallback = primary?.provider === "openrouter" ? nvidia : openrouter;
  return { primary, fallback };
}

/** The provider currently active as primary, if any. */
export function getActiveProvider(data: FinancialData): AiProvider | null {
  return resolveProviders(data).primary?.provider ?? null;
}

/** True when at least one AI provider is configured. */
export function isAnyProviderConfigured(data: FinancialData): boolean {
  return resolveProviders(data).primary !== null;
}
