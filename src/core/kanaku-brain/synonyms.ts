// src/utils/kanaku-brain/synonyms.ts
// Field synonyms: maps canonical field names to the column headers seen
// across different statement types. Extensible — add new statement types
// by appending synonyms to the relevant canonical field.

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

/** All canonical field names. */
export const FIELD_NAMES = Object.keys(FIELD_SYNONYMS) as Array<keyof typeof FIELD_SYNONYMS>;

/**
 * Return the synonyms registered for a canonical field.
 * Useful when building prompts or debugging extraction mismatches.
 */
export function getSynonymsForField(field: keyof typeof FIELD_SYNONYMS): string[] {
  return [...(FIELD_SYNONYMS[field] ?? [])];
}

/**
 * Find which canonical field a raw column header likely maps to.
 * Case-insensitive, trimmed comparison. Returns null when no match.
 * Useful for debugging: "why did this column get ignored?"
 */
export function findFieldBySynonym(rawHeader: string): string | null {
  const normalized = rawHeader.trim().toUpperCase();
  for (const [field, syns] of Object.entries(FIELD_SYNONYMS)) {
    if (syns.some((s) => s.trim().toUpperCase() === normalized)) {
      return field;
    }
  }
  return null;
}

/**
 * Check whether a raw header string matches any known synonym for a field.
 */
export function isSynonymFor(rawHeader: string, field: keyof typeof FIELD_SYNONYMS): boolean {
  return findFieldBySynonym(rawHeader) === field;
}

/** Transaction field names that appear in StatementTransaction. */
export const TRANSACTION_FIELD_NAMES: Array<keyof StatementTransaction> = [
  "date",
  "description",
  "debit",
  "credit",
  "amount",
  "balance",
  "accountNumber",
  "category",
  "transactionId",
  "checkNumber",
] as const;
