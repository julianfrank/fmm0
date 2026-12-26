// src/utils/networth.ts
// Monthly net worth statement computation shared across tabs.
import { thisMonth } from "./format";
import type { FinancialData, MonthlyNetworth } from "../types";

export interface Statement {
  month: string;
  totalAssets: number;
  spentThisMonth: number;
  networth: number;
}

export function sum(assets: { value: number }[]): number {
  return assets.reduce((s, a) => s + (a.value || 0), 0);
}

export function sumAmount(expenses: { amount: number }[]): number {
  return expenses.reduce((s, e) => s + (e.amount || 0), 0);
}

// Assets created up to and including month `m`
export function assetsUpTo(data: FinancialData, m: string): number {
  return sum(data.assets.filter((a) => (a.createdAt || "").slice(0, 7) <= m));
}

// Expenses dated inside month `m`
export function spentInMonth(data: FinancialData, m: string): number {
  return sumAmount(data.expenses.filter((e) => (e.date || "").slice(0, 7) === m));
}

export function statementFor(data: FinancialData, m: string): Statement {
  const totalAssets = assetsUpTo(data, m);
  const spentThisMonth = spentInMonth(data, m);
  return { month: m, totalAssets, spentThisMonth, networth: totalAssets - spentThisMonth };
}

export function currentStatement(data: FinancialData): Statement {
  return statementFor(data, thisMonth());
}

// One snapshot per month that has activity, oldest first, current month included.
export function recomputeHistory(data: FinancialData): MonthlyNetworth[] {
  const months = new Set<string>();
  for (const a of data.assets) months.add((a.createdAt || "").slice(0, 7));
  for (const e of data.expenses) months.add((e.date || "").slice(0, 7));
  months.add(thisMonth());
  const sorted = [...months].filter(Boolean).sort();
  return sorted.map((m) => {
    const s = statementFor(data, m);
    return {
      month: m,
      totalAssets: s.totalAssets,
      totalExpenses: s.spentThisMonth,
      networth: s.networth,
    };
  });
}
