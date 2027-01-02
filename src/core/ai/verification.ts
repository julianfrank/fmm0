export type AiVerificationState = {
  openrouterVerified: boolean;
  browserAiVerified: boolean;
};

const STORAGE_KEY = "fmm0_ai_verification";

function hasLocalStorage(): boolean {
  try {
    return typeof localStorage !== "undefined" && !!localStorage;
  } catch {
    return false;
  }
}

function read(): AiVerificationState | null {
  if (!hasLocalStorage()) return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AiVerificationState> | null;
    if (!parsed || typeof parsed !== "object") return null;
    return {
      openrouterVerified: parsed.openrouterVerified === true,
      browserAiVerified: parsed.browserAiVerified === true,
    };
  } catch {
    return null;
  }
}

function write(state: AiVerificationState): void {
  if (!hasLocalStorage()) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage failures (private mode/quota)
  }
}

export function getAiVerification(data?: { orKey?: string | null } | null): AiVerificationState {
  const stored = read();
  // A saved OpenRouter key was only saveable after a successful test (and the save flow marks it).
  // Keep this as a fallback so existing/legacy saved keys remain verified even if localStorage state
  // was partially written (e.g. Browser AI verified later) or missing.
  const openrouterVerifiedByKey = !!data?.orKey?.trim();
  if (stored) {
    return {
      openrouterVerified: stored.openrouterVerified || openrouterVerifiedByKey,
      browserAiVerified: stored.browserAiVerified,
    };
  }
  // Backward compat: no stored verification state yet.
  return { openrouterVerified: openrouterVerifiedByKey, browserAiVerified: false };
}

export function markOpenRouterVerified(): void {
  const current = read() ?? { openrouterVerified: false, browserAiVerified: false };
  write({ ...current, openrouterVerified: true });
}

export function clearOpenRouterVerification(): void {
  const current = read() ?? { openrouterVerified: false, browserAiVerified: false };
  write({ ...current, openrouterVerified: false });
}

export function markBrowserAiVerified(): void {
  const current = read() ?? { openrouterVerified: false, browserAiVerified: false };
  write({ ...current, browserAiVerified: true });
}

export function clearBrowserAiVerification(): void {
  const current = read() ?? { openrouterVerified: false, browserAiVerified: false };
  write({ ...current, browserAiVerified: false });
}

/** Reset on erase-all / fresh JSON import so imported or stale flags don't linger. */
export function resetAiVerification(): void {
  write({ openrouterVerified: false, browserAiVerified: false });
}

export function isAnyProviderVerified(data?: { orKey?: string | null } | null): boolean {
  const v = getAiVerification(data);
  return v.openrouterVerified || v.browserAiVerified;
}
