export type ThemeMode = "light" | "dark" | "auto" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "fmm0-theme";
export const THEME_COORDS_KEY = "fmm0-theme-coords";
const DARK_START_HOUR = 19; // fallback
const LIGHT_START_HOUR = 7; // fallback

type Coords = { lat: number; lon: number };

export function isThemeMode(v: unknown): v is ThemeMode {
  return v === "light" || v === "dark" || v === "auto" || v === "system";
}

export function readThemeMode(): ThemeMode {
  try {
    const v = localStorage.getItem(THEME_STORAGE_KEY);
    return isThemeMode(v) ? v : "system";
  } catch {
    return "system";
  }
}

export function writeThemeMode(mode: ThemeMode): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // ignore storage failures (private mode / denied)
  }
}

function readCoords(): Coords | null {
  try {
    const raw = localStorage.getItem(THEME_COORDS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { lat?: unknown; lon?: unknown };
    if (typeof parsed.lat === "number" && typeof parsed.lon === "number") {
      return { lat: parsed.lat, lon: parsed.lon };
    }
    return null;
  } catch {
    return null;
  }
}

function writeCoords(coords: Coords): void {
  try {
    localStorage.setItem(THEME_COORDS_KEY, JSON.stringify(coords));
  } catch {
    // ignore
  }
}

export function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined" || !window.matchMedia) return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}
function toDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}
function normalizeHours(h: number): number {
  return ((h % 24) + 24) % 24;
}

/**
 * Sunrise/sunset approximation (NOAA solar calculations, simplified).
 * Returns local-clock hours [0..24) for sunrise and sunset.
 */
function sunTimes(
  date: Date,
  lat: number,
  lon: number,
): { sunrise: number; sunset: number } | null {
  try {
    const start = new Date(date.getFullYear(), 0, 0);
    const diff = date.getTime() - start.getTime();
    const dayOfYear = Math.floor(diff / 86400000);
    // approximate solar noon / declination / hour angle
    const lngHour = lon / 15;
    const calc = (isSunrise: boolean) => {
      const t = dayOfYear + ((isSunrise ? 6 : 18) - lngHour) / 24;
      const M = 0.9856 * t - 3.289;
      let L = M + 1.916 * Math.sin(toRad(M)) + 0.02 * Math.sin(toRad(2 * M)) + 282.634;
      L = ((L % 360) + 360) % 360;
      let RA = toDeg(Math.atan(0.91764 * Math.tan(toRad(L))));
      RA = ((RA % 360) + 360) % 360;
      const Lquadrant = Math.floor(L / 90) * 90;
      const RAquadrant = Math.floor(RA / 90) * 90;
      RA = (RA + (Lquadrant - RAquadrant)) / 15;
      const sinDec = 0.39782 * Math.sin(toRad(L));
      const cosDec = Math.cos(Math.asin(sinDec));
      const cosH =
        (Math.cos(toRad(90.833)) - sinDec * Math.sin(toRad(lat))) / (cosDec * Math.cos(toRad(lat)));
      if (cosH > 1 || cosH < -1) return null; // polar day/night
      const H = (isSunrise ? 360 - toDeg(Math.acos(cosH)) : toDeg(Math.acos(cosH))) / 15;
      const T = H + RA - 0.06571 * t - 6.622;
      const UT = normalizeHours(T - lngHour);
      // convert UT to local hours
      const tzOffsetHours = -date.getTimezoneOffset() / 60;
      return normalizeHours(UT + tzOffsetHours);
    };
    const sunrise = calc(true);
    const sunset = calc(false);
    if (sunrise == null || sunset == null) return null;
    return { sunrise, sunset };
  } catch {
    return null;
  }
}

function isDarkByTime(date: Date, coords: Coords | null): boolean {
  if (coords) {
    const times = sunTimes(date, coords.lat, coords.lon);
    if (times) {
      const hour = date.getHours() + date.getMinutes() / 60;
      // dark after sunset or before sunrise
      return hour >= times.sunset || hour < times.sunrise;
    }
  }
  const hour = date.getHours();
  return hour >= DARK_START_HOUR || hour < LIGHT_START_HOUR;
}

export function resolveTheme(
  mode: ThemeMode,
  date = new Date(),
  coords?: Coords | null,
): ResolvedTheme {
  if (mode === "light") return "light";
  if (mode === "dark") return "dark";
  if (mode === "system") return getSystemTheme();
  const c = coords === undefined ? readCoords() : coords;
  return isDarkByTime(date, c) ? "dark" : "light";
}

export function applyResolvedTheme(theme: ResolvedTheme): void {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
}

export function applyThemeMode(mode: ThemeMode): ResolvedTheme {
  const resolved = resolveTheme(mode);
  applyResolvedTheme(resolved);
  return resolved;
}

export function getStoredCoords(): Coords | null {
  return readCoords();
}

export function requestAndStoreCoords(): Promise<Coords | null> {
  if (typeof navigator === "undefined" || !navigator.geolocation) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        writeCoords(coords);
        resolve(coords);
      },
      () => resolve(null),
      { timeout: 8000, maximumAge: 86400000, enableHighAccuracy: false },
    );
  });
}

/** Ensure auto mode has coords; requests permission only when needed. */
export async function ensureAutoCoords(): Promise<Coords | null> {
  const existing = readCoords();
  if (existing) return existing;
  return requestAndStoreCoords();
}
