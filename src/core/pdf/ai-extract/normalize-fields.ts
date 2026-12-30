import { LOG_PREFIX } from "./constants";

export function normalizeDate(raw: unknown): string | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw !== "string") return null;
  const s = raw.trim();
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const d = new Date(s + "T00:00:00Z");
    return Number.isNaN(d.getTime()) ? null : s;
  }
  const mdy = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (mdy) {
    const mm = mdy[1].padStart(2, "0");
    const dd = mdy[2].padStart(2, "0");
    const yyyy = mdy[3];
    const iso = `${yyyy}-${mm}-${dd}`;
    const d = new Date(iso + "T00:00:00Z");
    return Number.isNaN(d.getTime()) ? null : iso;
  }
  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
  console.debug(LOG_PREFIX, "date normalize failed", { raw });
  return null;
}

export function normalizeAmount(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw === "string") {
    let s = raw.trim();
    let negative = false;
    if (/^\(.*\)$/.test(s)) {
      negative = true;
      s = s.slice(1, -1);
    }
    s = s.replace(/[$,\s]/g, "");
    if (s.startsWith("-")) {
      negative = true;
      s = s.slice(1);
    }
    if (s.endsWith("-")) {
      negative = true;
      s = s.slice(0, -1);
    }
    const n = Number(s);
    if (Number.isFinite(n)) return negative ? -Math.abs(n) : n;
  }
  console.debug(LOG_PREFIX, "amount normalize failed", { raw });
  return null;
}

export function cleanString(raw: unknown): string {
  if (typeof raw === "string") return raw.replace(/\s+/g, " ").trim();
  if (raw == null) return "";
  return JSON.stringify(raw).replace(/\s+/g, " ").trim();
}
