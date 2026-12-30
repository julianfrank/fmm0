// src/utils/kanaku-brain/examples.ts
// Few-shot examples: real rows from the three sample statements mapped to
// their normalized output. Extensible — add new examples to FEW_SHOT_EXAMPLES
// without touching prompt-building logic.

import type { StatementTransaction } from "./schema";

/** A single few-shot example: raw statement row -> normalized transaction. */
export interface FewShotExample {
  raw: string;
  normalized: StatementTransaction;
}

/** Few-shot examples from the three sample statements. */
export const FEW_SHOT_EXAMPLES: FewShotExample[] = [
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
      category: "other",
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
      category: "other",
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
    raw: "01-12-2022 BHARTIARTL BUY 10,500",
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

/** Total number of examples. */
export const EXAMPLE_COUNT = FEW_SHOT_EXAMPLES.length;

/**
 * Find examples whose raw text contains a keyword (case-insensitive).
 * Useful for debugging: "which examples mention EMI?"
 */
export function findExamplesByKeyword(keyword: string): FewShotExample[] {
  const upper = keyword.toUpperCase();
  return FEW_SHOT_EXAMPLES.filter((ex) => ex.raw.toUpperCase().includes(upper));
}

/**
 * Find examples whose normalized category matches.
 */
export function findExamplesByCategory(category: string): FewShotExample[] {
  return FEW_SHOT_EXAMPLES.filter((ex) => ex.normalized.category === category);
}

/** Build the few-shot section of the extraction prompt. */
export function buildFewShotSection(): string {
  const lines = FEW_SHOT_EXAMPLES.map(
    (ex) => `- Raw: "${ex.raw}"\n  → ${JSON.stringify(ex.normalized)}`,
  );
  return lines.join("\n");
}
