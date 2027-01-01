import type { FinancialData } from "../types";
import {
  DEFAULT_OPENROUTER_MODEL,
  type AiProvider,
  type ProviderConfig,
  type ResolvedProviders,
} from "./types";
import { getAiVerification } from "./verification";

/**
 * OpenRouter call route: delegates to the existing SDK-backed askAI.
 */
export function openRouterConfig(data: FinancialData): ProviderConfig | null {
  const key = data.orKey?.trim();
  if (!key) return null;
  return {
    provider: "openrouter",
    apiKey: key,
    model: data.orModel?.trim() || DEFAULT_OPENROUTER_MODEL,
  };
}

/**
 * Browser AI config — exists if the Prompt API is available in this browser.
 * Actual model readiness is validated at runtime (chat.ts).
 */
export function browserAIConfig(_data: FinancialData): ProviderConfig | null {
  // Check if the Prompt API exists in the global scope.
  if (typeof (globalThis as any).LanguageModel === "undefined") {
    return null;
  }
  return {
    provider: "browser-ai",
    apiKey: "",
    model: "",
  };
}

export function resolveProviders(data: FinancialData): ResolvedProviders {
  const verification = getAiVerification(data);
  const openrouter = verification.openrouterVerified ? openRouterConfig(data) : null;
  // Prompt API is the mandatory baseline (app gates login on it), so treat Browser AI as available
  // when the API exists. OpenRouter remains an optional "better intelligence" layer.
  const browserAI = browserAIConfig(data);

  if (!openrouter && !browserAI) {
    return { primary: null, fallback: null };
  }

  let primary: ProviderConfig | null = null;
  if (data.primaryProvider === "browser-ai" && browserAI) {
    primary = browserAI;
  } else if (data.primaryProvider === "openrouter" && openrouter) {
    primary = openrouter;
  } else if (openrouter) {
    // C: prefer OpenRouter when configured/verified; Prompt API is baseline fallback.
    primary = openrouter;
  } else {
    primary = browserAI;
  }

  const fallback = primary?.provider === "openrouter" ? browserAI : openrouter;
  return { primary, fallback };
}

export function getActiveProvider(data: FinancialData): AiProvider | null {
  return resolveProviders(data).primary?.provider ?? null;
}

export function isAnyProviderConfigured(data: FinancialData): boolean {
  return resolveProviders(data).primary !== null;
}
