import { useCallback, useEffect, useState } from "react";
import {
  applyResolvedTheme,
  ensureAutoCoords,
  getStoredCoords,
  getSystemTheme,
  readThemeMode,
  requestAndStoreCoords,
  resolveTheme,
  writeThemeMode,
  type ResolvedTheme,
  type ThemeMode,
} from "./theme";

export function useTheme() {
  const [mode, setModeState] = useState<ThemeMode>(() => readThemeMode());
  const [resolved, setResolved] = useState<ResolvedTheme>(() =>
    typeof document !== "undefined" && document.documentElement.dataset.theme === "dark"
      ? "dark"
      : resolveTheme(readThemeMode()),
  );

  const applyMode = useCallback((next: ThemeMode) => {
    const r = resolveTheme(next);
    applyResolvedTheme(r);
    setResolved(r);
  }, []);

  const setMode = useCallback(
    async (next: ThemeMode) => {
      setModeState(next);
      writeThemeMode(next);

      if (next === "auto") {
        // Request geolocation only when Auto is selected (user gesture).
        const coords = await ensureAutoCoords();
        const r = resolveTheme("auto", new Date(), coords);
        applyResolvedTheme(r);
        setResolved(r);
        return;
      }

      applyMode(next);
    },
    [applyMode],
  );

  useEffect(() => {
    // Keep resolved theme in sync with OS when in system mode.
    if (mode !== "system") return;
    const mql = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!mql) return;
    const onChange = () => {
      const r = getSystemTheme();
      applyResolvedTheme(r);
      setResolved(r);
    };
    mql.addEventListener?.("change", onChange);
    return () => mql.removeEventListener?.("change", onChange);
  }, [mode]);

  useEffect(() => {
    // Re-evaluate auto mode periodically (sunrise/sunset boundary).
    if (mode !== "auto") return;
    const tick = () => {
      const r = resolveTheme("auto", new Date(), getStoredCoords());
      applyResolvedTheme(r);
      setResolved(r);
    };
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, [mode]);

  // If auto is active but we somehow lack coords (e.g. storage cleared),
  // we keep fallback behavior; user can re-select Auto to re-prompt.
  useEffect(() => {
    if (mode !== "auto") return;
    // no-op: ensure initial apply
    const r = resolveTheme("auto", new Date(), getStoredCoords());
    applyResolvedTheme(r);
    setResolved(r);
  }, [mode]);

  return { mode, resolved, setMode, requestLocation: requestAndStoreCoords };
}
