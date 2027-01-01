import type { ExtractedTransaction } from "./types";
import type { Asset, Expense, ExpenseCategory, FinancialData } from "../types";
import { uid } from "../types";
import { deriveAssets, deriveExpenses } from "../ledger-views";

const LOG_PREFIX = "[PDFImport:dedupe]";

export function normalizeDescription(desc: string): string {
  return desc
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function amountKey(amount: number): string {
  return (Math.round(Math.abs(amount) * 100) / 100).toFixed(2);
}

export function makeDedupeKey(parts: {
  date: string;
  description: string;
  amount: number;
  transactionId?: string | null;
  checkNumber?: string | null;
}): string {
  const id = (parts.transactionId || parts.checkNumber || "").toString().trim().toLowerCase();
  const base = `${parts.date}|${normalizeDescription(parts.description)}|${amountKey(parts.amount)}`;
  return id ? `${base}|id:${id}` : base;
}

export function makeLooseDedupeKey(parts: {
  date: string;
  description: string;
  amount: number;
}): string {
  return `${parts.date}|${normalizeDescription(parts.description)}|${amountKey(parts.amount)}`;
}

export function buildExistingKeys(data: FinancialData): Set<string> {
  const keys = new Set<string>();
  const expenses = deriveExpenses(data);
  const assets = deriveAssets(data);
  for (const e of expenses) {
    const base = { date: e.date, description: e.description, amount: e.amount };
    keys.add(makeLooseDedupeKey(base));
    keys.add(
      makeDedupeKey({ ...base, transactionId: e.transactionId, checkNumber: e.checkNumber }),
    );
  }
  for (const a of assets) {
    const date = (a.createdAt || "").slice(0, 10) || "unknown";
    const base = { date, description: a.name, amount: a.value };
    keys.add(makeLooseDedupeKey(base));
    keys.add(
      makeDedupeKey({ ...base, transactionId: a.transactionId, checkNumber: a.checkNumber }),
    );
  }
  console.info(LOG_PREFIX, "built existing dedupe keys", {
    expenseCount: expenses.length,
    assetCount: assets.length,
    keyCount: keys.size,
  });
  return keys;
}

export type ClassifiedRecord = { type: "expense"; data: Expense } | { type: "asset"; data: Asset };

export function classifyAndBuildRecord(
  tx: ExtractedTransaction & { category?: ExpenseCategory },
  sourceFileName: string,
): ClassifiedRecord {
  const absAmount = Math.abs(tx.amount);
  const meta = {
    transactionId: tx.transaction_id ?? null,
    runningBalance: tx.running_balance ?? null,
    checkNumber: tx.check_number ?? null,
    sourceFile: sourceFileName,
  };

  if (tx.amount < 0) {
    const expense: Expense = {
      id: uid(),
      category: (tx.category as ExpenseCategory) || "other",
      amount: absAmount,
      description: tx.description,
      date: tx.date,
      createdAt: tx.date + "T00:00:00.000Z",
      ...meta,
    };
    console.debug(LOG_PREFIX, "classified as expense", {
      date: tx.date,
      amount: tx.amount,
      description: tx.description,
      category: expense.category,
    });
    return { type: "expense", data: expense };
  }

  const asset: Asset = {
    id: uid(),
    name: tx.description,
    type: "cash",
    value: absAmount,
    note: `Imported from PDF: ${sourceFileName}`,
    createdAt: tx.date + "T00:00:00.000Z",
    ...meta,
  };
  console.debug(LOG_PREFIX, "classified as asset (cash inflow)", {
    date: tx.date,
    amount: tx.amount,
    description: tx.description,
  });
  return { type: "asset", data: asset };
}
