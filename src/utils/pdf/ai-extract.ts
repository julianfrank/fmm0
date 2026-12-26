import type { ExtractedTransaction, ProgressCallback } from "./types";
import type { ExpenseCategory } from "../../types";
import { askAI, DEFAULT_AI_MODEL } from "../coach";

const LOG_PREFIX = "[PDFImport:ai-extract]";

const ALLOWED_CATEGORIES: ExpenseCategory[] = [
  "food",
  "transport",
  "education",
  "entertainment",
  "clothes",
  "subscriptions",
  "health",
  "housing",
  "utilities",
  "other",
];

const CATEGORY_ALIASES: Record<string, ExpenseCategory> = {
  groceries: "food",
  grocery: "food",
  dining: "food",
  restaurant: "food",
  meal: "food",
  travel: "transport",
  taxi: "transport",
  uber: "transport",
  gas: "transport",
  fuel: "transport",
  school: "education",
  books: "education",
  tuition: "education",
  movies: "entertainment",
  games: "entertainment",
  fun: "entertainment",
  clothing: "clothes",
  apparel: "clothes",
  shoes: "clothes",
  shopping: "clothes",
  subscription: "subscriptions",
  streaming: "subscriptions",
  medical: "health",
  pharmacy: "health",
  doctor: "health",
  rent: "housing",
  mortgage: "housing",
  utility: "utilities",
  electric: "utilities",
  electricity: "utilities",
  water: "utilities",
  internet: "utilities",
  phone: "utilities",
};

export function normalizeCategory(raw: unknown): ExpenseCategory {
  if (typeof raw !== "string") return "other";
  const v = raw.trim().toLowerCase();
  if ((ALLOWED_CATEGORIES as string[]).includes(v)) return v as ExpenseCategory;
  if (CATEGORY_ALIASES[v]) return CATEGORY_ALIASES[v];
  for (const cat of ALLOWED_CATEGORIES) {
    if (v.includes(cat)) return cat;
  }
  for (const [alias, cat] of Object.entries(CATEGORY_ALIASES)) {
    if (v.includes(alias)) return cat;
  }
  console.debug(LOG_PREFIX, "category fallback to other", { raw: v });
  return "other";
}

function normalizeDate(raw: unknown): string | null {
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

function normalizeAmount(raw: unknown): number | null {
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

function cleanString(raw: unknown): string {
  if (typeof raw === "string") return raw.replace(/\s+/g, " ").trim();
  if (raw == null) return "";
  return JSON.stringify(raw).replace(/\s+/g, " ").trim();
}

function extractJsonArray(text: string): unknown[] {
  let t = text.trim();
  console.debug(LOG_PREFIX, "raw AI response length", {
    length: t.length,
    preview: t.slice(0, 300),
  });
  t = t
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const start = t.indexOf("[");
  const end = t.lastIndexOf("]");
  if (start === -1 || end === -1 || end <= start) {
    const parsed = JSON.parse(t);
    if (Array.isArray(parsed)) return parsed;
    throw new Error("AI response was not a JSON array");
  }
  const parsed = JSON.parse(t.slice(start, end + 1));
  if (!Array.isArray(parsed)) throw new Error("AI response was not a JSON array");
  return parsed;
}

export interface RawExtracted extends ExtractedTransaction {
  category?: ExpenseCategory;
}

export async function extractTransactionsWithAI(
  pdfText: string,
  orKey: string,
  fileName: string,
  onProgress?: ProgressCallback,
  model: string = DEFAULT_AI_MODEL,
): Promise<RawExtracted[]> {
  const clipped = pdfText.length > 12000 ? pdfText.slice(0, 12000) : pdfText;
  console.info(LOG_PREFIX, "start", {
    fileName,
    inputTextLength: pdfText.length,
    clippedLength: clipped.length,
  });

  onProgress?.({
    stage: "ai_extracting",
    message: "Sending statement text to AI for extraction…",
    percent: 60,
    metrics: { textChars: clipped.length },
  });

  const prompt = `You extract financial transactions from a statement PDF text.
Return ONLY a JSON array. No prose, no markdown, no code fences.

Each item must have these fields:
{
  "date": "YYYY-MM-DD",
  "description": "payee or merchant or transaction description",
  "amount": number,
  "running_balance": number or null,
  "transaction_id": "string or null",
  "category": "one of: food, transport, education, entertainment, clothes, subscriptions, health, housing, utilities, other",
  "check_number": "string or null"
}

Rules:
- Include EVERY transaction you can find.
- date must be YYYY-MM-DD. Convert if needed.
- amount sign: positive = money in/deposit/credit/refund. negative = money out/charge/debit/payment.
- If debit/credit columns are separate, use sign accordingly.
- category must be one of the allowed values.
- Use null when a field is not present.
- Return ONLY the JSON array.

Statement file name: ${fileName}

Statement text:
"""
${clipped}
"""`;

  let response: string;
  try {
    console.info(LOG_PREFIX, "askAI request", { model, promptLength: prompt.length });
    response = await askAI(orKey, [], prompt, model);
    console.info(LOG_PREFIX, "AI response received", {
      length: response?.length ?? 0,
      preview: response?.slice(0, 300),
    });
  } catch (e) {
    console.error(LOG_PREFIX, "askAI failed", {
      model,
      error: e instanceof Error ? e.message : String(e),
    });
    throw e;
  }

  onProgress?.({
    stage: "ai_extracting",
    message: "AI response received. Parsing transactions…",
    percent: 75,
    metrics: { textChars: clipped.length },
  });

  const items = extractJsonArray(response);
  console.info(LOG_PREFIX, "parsed JSON array", { itemCount: items.length });

  const out: RawExtracted[] = [];
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (!item || typeof item !== "object") {
      console.debug(LOG_PREFIX, "skip non-object item", { index: i, item });
      continue;
    }
    const r = item as Record<string, unknown>;
    const date = normalizeDate(r.date);
    const description = cleanString(r.description);
    const amount = normalizeAmount(r.amount);
    if (!date || !description || amount === null || amount === 0) {
      console.debug(LOG_PREFIX, "skip invalid item", {
        index: i,
        date,
        description,
        amount,
        raw: r,
      });
      continue;
    }

    const runningBalance = normalizeAmount(r.running_balance);
    const txId = r.transaction_id == null ? null : cleanString(r.transaction_id) || null;
    const checkNo = r.check_number == null ? null : cleanString(r.check_number) || null;
    const category = normalizeCategory(r.category);

    out.push({
      date,
      description,
      amount,
      running_balance: runningBalance,
      transaction_id: txId,
      check_number: checkNo,
      category,
    });
  }

  onProgress?.({
    stage: "ai_extracting",
    message: `Found ${out.length} valid transaction${out.length === 1 ? "" : "s"} from AI output.`,
    percent: 82,
    metrics: { textChars: clipped.length, extracted: out.length },
  });

  console.info(LOG_PREFIX, "normalized transactions", { in: items.length, out: out.length });
  return out;
}
