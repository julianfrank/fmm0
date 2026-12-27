import type { ExpenseCategory } from "../../../types";
import { ALLOWED_CATEGORIES, CATEGORY_ALIASES, LOG_PREFIX } from "./constants";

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
