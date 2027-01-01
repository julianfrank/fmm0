// src/utils/networth.ts
// Monthly net worth statement computation derived from the canonical ledger.
import { thisMonth } from "./format";
import { getAccount, monthOf } from "./ledger";
import type { FinancialData, MonthlyNetworth } from "./types";

export interface Statement {
  month: string;
  totalAssets: number;
  spentThisMonth: number;
  networth: number;
}

export function sum(nums: number[]): number {
  return nums.reduce((s, n) => s + (n || 0), 0);
}

export function sumAmount(items: { amount: number }[]): number {
  return items.reduce((s, e) => s + (e.amount || 0), 0);
}

export function statementFor(data: FinancialData, m: string): Statement {
  let netAssets = 0;
  let spentThisMonth = 0;
  for (const e of data.ledger?.entries || []) {
    const em = e.month || monthOf(e.date);
    if (em > m) continue;
    for (const p of e.postings || []) {
      const acc = getAccount(data.ledger, p.accountId);
      if (!acc) continue;
      const amt = Number(p.amount) || 0;
      const sign = p.side === "debit" ? 1 : -1;
      if (acc.type === "asset") netAssets += sign * amt;
      if (acc.type === "liability") netAssets -= sign * amt;
      if (em === m && acc.type === "expense") spentThisMonth += p.side === "debit" ? amt : -amt;
    }
  }
  return {
    month: m,
    totalAssets: Math.round(netAssets * 100) / 100,
    spentThisMonth: Math.round(spentThisMonth * 100) / 100,
    networth: Math.round(netAssets * 100) / 100,
  };
}

export function currentStatement(data: FinancialData): Statement {
  return statementFor(data, thisMonth());
}

export function recomputeHistory(data: FinancialData): MonthlyNetworth[] {
  const months = new Set<string>();
  for (const e of data.ledger?.entries || []) months.add(e.month || monthOf(e.date));
  months.add(thisMonth());
  const sorted = [...months].filter((m) => /^\d{4}-\d{2}$/.test(m)).sort();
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
