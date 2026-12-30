// src/utils/kanaku-brain/classifiers.ts
// Classification keywords: classify a transaction row as income/money-in,
// expense/money-out, or asset/investment. Extensible — add new keywords
// to the relevant list without touching core logic.

/** Canonical category used when no specific category matches. */
export const OTHER_CATEGORY = "other";

/** Keywords that classify a row as income / credit / money-in. */
export const INCOME_KEYWORDS: string[] = [
  "SALARY",
  "SALARY CREDIT",
  "FREELANCE RECEIPT",
  "RENTAL RECEIPT",
  "CLIENT INVOICE",
  "CLIENT ADVANCE",
  "CLIENT RECEIPT",
  "FRIEND REPAYMENT",
  "INTEREST",
  "SAVINGS INTEREST",
  "INTEREST ACCRUAL",
  "DIVIDEND",
  "BUY", // mutual fund buy with external capital
];

/** Keywords that classify a row as expense / debit / money-out. */
export const EXPENSE_KEYWORDS: string[] = [
  "GROCERY",
  "GROCERIES",
  "SUPERMARKET",
  "VEGETABLES",
  "FUEL",
  "CAB",
  "DINING",
  "RESTAURANT",
  "ELECTRICITY",
  "INTERNET",
  "MOBILE RECHARGE",
  "PHARMACY",
  "MEDICAL CONSULT",
  "HOUSEHOLD REPAIR",
  "SCHOOL FEES",
  "RENT",
  "OFFICE RENT",
  "INSURANCE PREMIUM",
  "CLOTHING",
  "ONLINE SHOPPING",
  "SHOPPING",
  "SUBSCRIPTIONS",
  "SOFTWARE SUBSCRIPTIONS",
  "VENDOR PAYMENT",
  "CONTRACTOR PAYMENT",
  "GST",
  "TAX",
  "TDS",
  "EMI",
  "HOME LOAN EMI",
  "TWO WHEELER EMI",
  "FAMILY TRANSFER",
  "TRANSFER TO RD",
  "PARTIAL PREMATURE REDEMPTION",
];

/** Keywords that classify a row as an asset / investment. */
export const ASSET_KEYWORDS: string[] = [
  "SIP",
  "SIP INVESTMENT",
  "MUTUAL FUND",
  "STOCK",
  "EQUITIES",
  "BOND",
  "BONDS",
  "FIXED DEPOSIT",
  "FD",
  "RECURRING DEPOSIT",
  "RD",
  "LAND",
  "FLAT",
  "PROPERTY",
  "REAL ESTATE",
  "TRADE",
  "BUY",
  "SELL",
];

/** All classification keyword lists, keyed by category label. */
export const KEYWORD_LISTS: Record<string, string[]> = {
  income: INCOME_KEYWORDS,
  expense: EXPENSE_KEYWORDS,
  asset: ASSET_KEYWORDS,
  other: [OTHER_CATEGORY],
};

/**
 * Classify a transaction description into a category.
 * Returns one of: "income", "expense", "asset", or "other".
 * Matching is case-insensitive and checks for keyword containment.
 * Priority: asset > income > expense > other (specific investment terms
 * like SIP/FD should win over generic income terms like BUY).
 */
export function classifyDescription(description: string): string {
  const upper = description.toUpperCase();

  // Asset/investment keywords checked first (most specific).
  for (const kw of ASSET_KEYWORDS) {
    if (upper.includes(kw.toUpperCase())) return "asset";
  }
  // Expense keywords next (TDS, EMI, taxes are expenses even if they mention
  // interest; checked before income so "TDS ON INTEREST" → expense).
  for (const kw of EXPENSE_KEYWORDS) {
    if (upper.includes(kw.toUpperCase())) return "expense";
  }
  // Income keywords last.
  for (const kw of INCOME_KEYWORDS) {
    if (upper.includes(kw.toUpperCase())) return "income";
  }
  return OTHER_CATEGORY;
}

/**
 * Return the keyword list for a given category label.
 * Returns the live array reference (not a copy) — callers should not mutate it.
 * Useful for debugging: "which keywords triggered this classification?"
 */
export function getKeywordsForCategory(category: string): string[] {
  return KEYWORD_LISTS[category] ?? [];
}

/** Build the classification hints section of the extraction prompt. */
export function buildClassificationSection(): string {
  return `
Income / money-in keywords: ${INCOME_KEYWORDS.join(", ")}
Expense / money-out keywords: ${EXPENSE_KEYWORDS.join(", ")}
Asset / investment keywords: ${ASSET_KEYWORDS.join(", ")}
`.trim();
}
