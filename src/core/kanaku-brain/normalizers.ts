// src/utils/kanaku-brain/normalizers.ts
// Normalization rules + executable normalizers for amounts, dates, and
// account numbers. Extensible — add new rules to NORMALIZATION_RULES
// and new normalizer functions here without touching core logic.

/** Normalization rules documented as plain text (for prompts and docs). */
export const NORMALIZATION_RULES: string[] = [
  "Amounts may use Indian comma format (e.g. 85,000.00). Strip commas before parsing.",
  "Dates may be DD-MM-YYYY, DD/MM/YYYY, or YYYY-MM-DD. Convert to YYYY-MM-DD.",
  "Masked account numbers like XXXX XXXX 4821 should be stored as-is; never log full numbers.",
  "Debit and credit columns may be separate; sign = negative for debit, positive for credit.",
  "If a single signed amount column exists, positive = money in, negative = money out.",
  "FD/RD rows include interest accrual and TDS deductions; treat interest as income, TDS as expense.",
  "Multi-account statements repeat the table per account; tag each row with its account number.",
  "Investment statements may have a Stock Trade Register (Date/Security/Side/Trade value) — treat BUY as asset, SELL as reduction.",
  "Wealth statements include real estate (Land/Flat) with modeled values — treat as assets.",
  "Opening balance is the starting balance; closing balance is the ending balance for the period.",
];

/** Build the normalization rules section of the extraction prompt. */
export function buildNormalizationSection(): string {
  return NORMALIZATION_RULES.map((r) => `- ${r}`).join("\n");
}

/**
 * Normalize an amount string that may use Indian comma format
 * (e.g. "85,000.00" → 85000). Returns null when unparseable.
 * Loggable: returns a { value, raw, ok } result for debugging.
 */
export interface NormalizeAmountResult {
  raw: string;
  value: number | null;
  ok: boolean;
}

export function normalizeAmount(raw: string | number | null | undefined): NormalizeAmountResult {
  if (raw === null || raw === undefined) {
    return { raw: String(raw), value: null, ok: false };
  }
  const input = String(raw);
  const cleaned = input.replace(/,/g, "").trim();
  const parsed = Number(cleaned);
  const ok = Number.isFinite(parsed) && cleaned.length > 0;
  return { raw: input, value: ok ? parsed : null, ok };
}

/**
 * Normalize a date string to YYYY-MM-DD.
 * Accepts DD-MM-YYYY, DD/MM/YYYY, YYYY-MM-DD, and ISO strings.
 * Returns null when unparseable.
 */
export interface NormalizeDateResult {
  raw: string;
  value: string | null;
  ok: boolean;
}

export function normalizeDate(raw: string | null | undefined): NormalizeDateResult {
  if (raw === null || raw === undefined) {
    return { raw: String(raw), value: null, ok: false };
  }
  const input = String(raw).trim();

  // Already YYYY-MM-DD or ISO.
  const isoMatch = input.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    const value = `${y}-${m}-${d}`;
    return { raw: input, value, ok: true };
  }

  // DD-MM-YYYY or DD/MM/YYYY.
  const dmyMatch = input.match(new RegExp("^(\\d{2})[-/](\\d{2})[-/](\\d{4})$"));
  if (dmyMatch) {
    const [, d, m, y] = dmyMatch;
    const value = `${y}-${m}-${d}`;
    return { raw: input, value, ok: true };
  }

  // MM-DD-YYYY (US style) - best effort.
  const mdyMatch = input.match(new RegExp("^(\\d{2})[-/](\\d{2})[-/](\\d{4})$"));
  if (mdyMatch && !dmyMatch) {
    const [, m, d, y] = mdyMatch;
    const value = `${y}-${m}-${d}`;
    return { raw: input, value, ok: true };
  }

  return { raw: input, value: null, ok: false };
}

/**
 * Normalize a masked account number. Stored as-is, never logged in full.
 * Returns null when empty.
 */
export function normalizeAccountNumber(raw: string | null | undefined): string | null {
  if (raw === null || raw === undefined) return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/** All normalizers keyed by field name, for batch normalization. */
export interface Normalizers {
  amount: (raw: string | number | null | undefined) => NormalizeAmountResult;
  date: (raw: string | null | undefined) => NormalizeDateResult;
  accountNumber: (raw: string | null | undefined) => string | null;
}

export const normalizers: Normalizers = {
  amount: normalizeAmount,
  date: normalizeDate,
  accountNumber: normalizeAccountNumber,
};
