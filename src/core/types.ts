/**
 * FMM0 core types (v1.1 schema).
 * Canonical source of truth is the double-entry ledger.
 */

import type { ExtractedTransaction } from "./pdf/types";

export type AssetType =
  | "cash"
  | "savings"
  | "investments"
  | "gold"
  | "electronics"
  | "vehicle"
  | "land"
  | "building"
  | "other";

export type ExpenseCategory =
  | "food"
  | "transport"
  | "education"
  | "entertainment"
  | "clothes"
  | "subscriptions"
  | "health"
  | "housing"
  | "utilities"
  | "other";

export type AccountType = "asset" | "liability" | "equity" | "income" | "expense";
export type PostingSide = "debit" | "credit";

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  /** Optional linkage to legacy/UI concepts (e.g. expense category, asset type). */
  subtype?: string | null;
  system?: boolean;
  archived?: boolean;
}

export interface Posting {
  accountId: string;
  amount: number; // positive
  side: PostingSide;
  note?: string | null;
  memberId?: string | null;
  memberName?: string | null;
}

export type JournalSource =
  | "manual"
  | "migration"
  | "reconciliation"
  | "import"
  | "ai-review"
  | "system";

export interface JournalEntry {
  id: string;
  date: string; // YYYY-MM-DD
  month: string; // YYYY-MM
  memo: string;
  source: JournalSource;
  postings: Posting[];
  createdAt: string;
  /** Optional metadata for UI/import traceability. */
  meta?: {
    importRecordType?: "asset" | "expense" | "income";
    category?: string | null;
    assetType?: string | null;
    sourceFile?: string | null;
    transactionId?: string | null;
    checkNumber?: string | null;
    runningBalance?: number | null;
    reconciledMonth?: string | null;
    aiSuggested?: boolean;
  };
}

export interface Ledger {
  accounts: Account[];
  entries: JournalEntry[];
}

/** Legacy/view shapes kept for UI adaptation (NOT stored as canonical FinancialData fields). */
export interface Asset {
  id: string;
  name: string;
  type: AssetType;
  value: number;
  note?: string;
  createdAt: string;
  transactionId?: string | null;
  runningBalance?: number | null;
  checkNumber?: string | null;
  sourceFile?: string;
  memberId?: string | null;
  memberName?: string | null;
  entryId?: string; // backing journal entry
}

export interface Expense {
  id: string;
  category: ExpenseCategory;
  amount: number;
  description: string;
  date: string;
  createdAt: string;
  transactionId?: string | null;
  runningBalance?: number | null;
  checkNumber?: string | null;
  sourceFile?: string;
  memberId?: string | null;
  memberName?: string | null;
  entryId?: string; // backing journal entry
}

export interface MonthlyNetworth {
  month: string; // YYYY-MM
  totalAssets: number;
  totalExpenses: number;
  networth: number;
}

export interface Profile {
  name: string;
}

export interface FamilyMember {
  id: string;
  name: string;
  aliases: string[];
  createdAt: string;
  source: "manual" | "import" | "discovered";
}

export interface PdfExtract {
  id: string;
  fileName: string;
  extractedAt: string;
  transactions: ExtractedTransaction[];
  memberId?: string | null;
  memberName?: string | null;
}

export type BudgetCategory = "income" | "fixed-spend" | "variable-spend" | "savings-debt";

export interface BudgetLine {
  id: string;
  category: BudgetCategory;
  item: string;
  budgeted: number;
  notes?: string;
}

export interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  savedSoFar: number;
  targetDate: string; // YYYY-MM
  category: string;
  priority: "high" | "medium" | "low";
}

export interface FinancialData {
  ledger: Ledger;
  networthHistory: MonthlyNetworth[];
  extracts: PdfExtract[];
  goals: Goal[];
  budgetLines: BudgetLine[];
  members: FamilyMember[];
  orKey: string | null;
  profile?: Profile;
  orModel: string | null;
  primaryProvider?: "openrouter" | "browser-ai" | null;
}

export const uid = (): string =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
