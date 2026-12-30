import { LOG_PREFIX } from "./constants";
import { normalizeCategory } from "./normalize-category";
import { cleanString, normalizeAmount, normalizeDate } from "./normalize-fields";
import type { RawExtracted } from "./types";

/** Validate and normalize each object returned by the AI into a transaction record. */
export function normalizeItems(items: unknown[]): RawExtracted[] {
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
  return out;
}
