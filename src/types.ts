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

export interface PdfExtract {
  id: string;
  fileName: string;
  extractedAt: string; // ISO date
  transactions: ExtractedTransaction[];
}

export interface FinancialData {
  assets: Asset[];
  expenses: Expense[];
  networthHistory: MonthlyNetworth[];
  extracts: PdfExtract[];
  orKey: string | null;
  profile?: Profile;
  orModel: string | null; // OpenRouter model selection (e.g., "openrouter/free", "openai/gpt-4o")
  primaryProvider?: "openrouter" | "browser-ai" | null;
}

export const uid = (): string =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
