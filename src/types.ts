// src/types.ts
// Data model for the Family Money Manager

export interface Asset {
  id: string;
  name: string;
  type: 'land' | 'building' | 'vehicle' | 'gold' | 'cash' | 'other';
  value: number; // in local currency
  note?: string;
  createdAt: string; // ISO date
}

export interface Expense {
  id: string;
  category: 'housing' | 'food' | 'transport' | 'utilities' | 'education' | 'health' | 'entertainment' | 'other';
  amount: number;
  description: string;
  date: string; // ISO date (YYYY-MM-DD)
  createdAt: string;
}

export interface MonthlyNetworth {
  month: string; // YYYY-MM
  totalAssets: number;
  totalExpenses: number;
  networth: number;
}

export interface FinancialData {
  assets: Asset[];
  expenses: Expense[];
  networthHistory: MonthlyNetworth[];
  orKey: string | null;
}

export const uid = (): string =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
