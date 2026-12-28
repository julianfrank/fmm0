// src/types.ts
// Data model for the Family Money Manager

import type { ExtractedTransaction } from "./utils/pdf/types";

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

export interface Asset {
  id: string;
  name: string;
  type: AssetType;
  value: number; // in local currency
  note?: string;
  createdAt: string; // ISO date
  // Optional import metadata (from PDF statements)
  transactionId?: string | null;
  runningBalance?: number | null;
  checkNumber?: string | null;
  sourceFile?: string;
  // Family member (discovered on the fly)
  memberId?: string | null;
  memberName?: string | null;
}

export interface Expense {
  id: string;
  category: ExpenseCategory;
  amount: number;
  description: string;
  date: string; // ISO date (YYYY-MM-DD)
  createdAt: string;
  // Optional import metadata (from PDF statements)
  transactionId?: string | null;
  runningBalance?: number | null;
  checkNumber?: string | null;
  sourceFile?: string;
  // Family member (discovered on the fly)
  memberId?: string | null;
  memberName?: string | null;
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
  name: string; // friendly/canonical name
  aliases: string[];
  createdAt: string;
  source: "manual" | "import" | "discovered";
}

export interface PdfExtract {
  id: string;
  fileName: string;
  extractedAt: string; // ISO date
  transactions: ExtractedTransaction[];
  memberId?: string | null;
  memberName?: string | null;
}

export type BudgetCategory = "income" | "fixed-spend" | "variable-spend" | "savings-debt";

export interface BudgetLine {
  id: string;
  category: BudgetCategory;
  item: string;
  budgeted: number; // user's planned amount for the month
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
  assets: Asset[];
  expenses: Expense[];
  networthHistory: MonthlyNetworth[];
  extracts: PdfExtract[];
  goals: Goal[];
  budgetLines: BudgetLine[];
  members: FamilyMember[];
  orKey: string | null;
  profile?: Profile;
  orModel: string | null; // OpenRouter model selection (e.g., "openrouter/free", "openai/gpt-4o")
  primaryProvider?: "openrouter" | "browser-ai" | null;
}

export const uid = (): string =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
