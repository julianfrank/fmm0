// src/utils/kanaku-brain/brain.ts
// Kanaku Brain: the knowledge the Kanaku AI uses to decipher future statements.
// Built from the three sample statements (all synthetic, password P@SSth3w0rd).
// Contains: field synonyms, normalization rules, and few-shot example rows.

import type { StatementTransaction } from "./schema";

/** Canonical field -> list of synonyms seen across statement types. */
export const FIELD_SYNONYMS: Record<string, string[]> = {
  date: ["DATE", "date"],
  description: ["NARRATION", "TRANSACTION DESCRIPTION", "DESCRIPTION", "Security", "Category"],
  debit: ["DEBIT (INR)", "DEBIT", "money out", "charge", "payment"],
  credit: ["CREDIT (INR)", "CREDIT", "money in", "deposit", "receipt"],
  amount: ["Trade value (INR)", "Amount (INR)"],
  balance: ["BALANCE (INR)", "BALANCE"],
  accountNumber: ["Account", "XXXX", "FD-XXXX", "RD-XXXX"],
  currency: ["Currency", "INR", "USD", "GBP"],
  statementPeriod: ["Statement period", "Period"],
  accountHolder: ["Account holder", "Customer", "Client"],
};

/** Keywords that classify a row as income / credit / money-in. */
export const INCOME_KEYWORDS = [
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
export const EXPENSE_KEYWORDS = [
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
export const ASSET_KEYWORDS = [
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

/** Normalization rules for amounts, dates, and account numbers. */
export const NORMALIZATION_RULES = [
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

/** Few-shot examples from the three sample statements. Each shows raw row -> normalized output. */
export const FEW_SHOT_EXAMPLES: Array<{ raw: string; normalized: StatementTransaction }> = [
  {
    raw: "01-12-2026 SALARY / ACME TECH SERVICES 85,000.00 161,500.00",
    normalized: {
      date: "2026-12-01",
      description: "SALARY / ACME TECH SERVICES",
      debit: null,
      credit: 85000.0,
      amount: 85000.0,
      balance: 161500.0,
      category: "other",
    },
  },
  {
    raw: "03-12-2026 NACH / HOME LOAN EMI 22,500.00 135,550.00",
    normalized: {
      date: "2026-12-03",
      description: "NACH / HOME LOAN EMI",
      debit: 22500.0,
      credit: null,
      amount: -22500.0,
      balance: 135550.0,
      category: "housing",
    },
  },
  {
    raw: "02-12-2026 UPI / GROCERY MART 3,450.00 158,050.00",
    normalized: {
      date: "2026-12-02",
      description: "UPI / GROCERY MART",
      debit: 3450.0,
      credit: null,
      amount: -3450.0,
      balance: 158050.0,
      category: "food",
    },
  },
  {
    raw: "30-12-2026 NEFT / SIP INVESTMENT 8,000.00 93,914.00",
    normalized: {
      date: "2026-12-30",
      description: "NEFT / SIP INVESTMENT",
      debit: 8000.0,
      credit: null,
      amount: -8000.0,
      balance: 93914.0,
      category: "other",
    },
  },
  {
    raw: "04-12-2026 ADDITIONAL FD BOOKING / LINKED TRANCHE 50,000.00 350,000.00",
    normalized: {
      date: "2026-12-04",
      description: "ADDITIONAL FD BOOKING / LINKED TRANCHE",
      debit: null,
      credit: 50000.0,
      amount: 50000.0,
      balance: 350000.0,
      accountNumber: "FD-XXXX 2208",
      category: "other",
    },
  },
  {
    raw: "03-12-2026 MONTHLY RD INSTALMENT 5,000.00 60,000.00",
    normalized: {
      date: "2026-12-03",
      description: "MONTHLY RD INSTALMENT",
      debit: null,
      credit: 5000.0,
      amount: 5000.0,
      balance: 60000.0,
      accountNumber: "RD-XXXX 7751",
      category: "other",
    },
  },
  {
    raw: "01-12-2026 BHARTIARTL BUY 10,500",
    normalized: {
      date: "2022-01-01",
      description: "BHARTIARTL BUY",
      debit: null,
      credit: null,
      amount: -10500.0,
      balance: null,
      category: "other",
    },
  },
  {
    raw: "Land A 2022-07 1,150,000 1,588,506",
    normalized: {
      date: "2022-07-01",
      description: "Land A",
      debit: null,
      credit: null,
      amount: 1150000.0,
      balance: null,
      category: "other",
    },
  },
];

/** Build the few-shot section of the extraction prompt. */
export function buildFewShotSection(): string {
  const lines = FEW_SHOT_EXAMPLES.map(
    (ex) => `- Raw: "${ex.raw}"\n  → ${JSON.stringify(ex.normalized)}`,
  );
  return lines.join("\n");
}

/** Build the field synonyms section of the extraction prompt. */
export function buildSynonymsSection(): string {
  const lines = Object.entries(FIELD_SYNONYMS).map(([key, syns]) => `- ${key}: ${syns.join(", ")}`);
  return lines.join("\n");
}

/** Build the normalization rules section of the extraction prompt. */
export function buildNormalizationSection(): string {
  return NORMALIZATION_RULES.map((r) => `- ${r}`).join("\n");
}

/** Build the classification hints section of the extraction prompt. */
export function buildClassificationSection(): string {
  return `
Income / money-in keywords: ${INCOME_KEYWORDS.join(", ")}
Expense / money-out keywords: ${EXPENSE_KEYWORDS.join(", ")}
Asset / investment keywords: ${ASSET_KEYWORDS.join(", ")}
`.trim();
}
