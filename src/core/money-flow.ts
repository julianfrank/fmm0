// src/core/money-flow.ts
// Pure money-flow model derived from the canonical ledger. No React, no DOM.

import { getAccount, monthOf } from "./ledger";
import type { BudgetLine, FinancialData, Goal } from "./types";

export type FlowPeriodKind =
  | "this-month"
  | "last-n-months"
  | "financial-year"
  | "calendar-year"
  | "from-beginning";

export interface FlowPeriod {
  kind: FlowPeriodKind;
  n?: number;
}

export interface FlowBucket {
  id: "fixed-spend" | "variable-spend" | "savings-debt";
  label: string;
  actual: number;
  budgeted: number;
}

export interface FlowGoal {
  id: string;
  name: string;
  saved: number;
  target: number;
}

export interface MemberAmount {
  name: string;
  amount: number;
}

export interface MoneyFlow {
  periodLabel: string;
  startMonth: string;
  endMonth: string;
  carryForward: number;
  moneyIn: number;
  available: number;
  expensesTotal: number;
  buckets: FlowBucket[];
  leftOver: number;
  goals: FlowGoal[];
  savingsAssigned: number;
  savingsUnassigned: number;
  incomeByMember: MemberAmount[];
  expensesByMember: MemberAmount[];
}

const FIXED = new Set(["housing", "utilities", "transport", "subscriptions", "health"]);
const SAVINGS_TYPES = new Set(["savings", "investments"]);

const monthRe = /^\d{4}-\d{2}$/;
function ym(y: number, m: number): string {
  return `${y}-${String(m).padStart(2, "0")}`;
}
function parseYm(s: string): { y: number; m: number } | null {
  if (!monthRe.test(s)) return null;
  const [y, m] = s.split("-").map(Number);
  if (!y || !m || m < 1 || m > 12) return null;
  return { y, m };
}
function cmpYm(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
function monthAdd(s: string, delta: number): string {
  const p = parseYm(s);
  if (!p) return s;
  const d = new Date(p.y, p.m - 1 + delta, 1);
  return ym(d.getFullYear(), d.getMonth() + 1);
}
function inRange(month: string, start: string, end: string): boolean {
  if (!monthRe.test(month)) return false;
  if (start && cmpYm(month, start) < 0) return false;
  if (cmpYm(month, end) > 0) return false;
  return true;
}
function before(month: string, start: string): boolean {
  return monthRe.test(month) && cmpYm(month, start) < 0;
}

function earliestMonth(data: FinancialData): string | null {
  let min: string | null = null;
  for (const e of data.ledger?.entries || []) {
    const m = e.month || monthOf(e.date);
    if (!monthRe.test(m)) continue;
    if (!min || cmpYm(m, min) < 0) min = m;
  }
  return min;
}

export function resolvePeriod(
  period: FlowPeriod,
  now: Date = new Date(),
): { start: string; end: string; label: string } {
  const end = ym(now.getFullYear(), now.getMonth() + 1);
  const y = now.getFullYear();
  const mo = now.getMonth() + 1;
  switch (period.kind) {
    case "this-month":
      return { start: end, end, label: "This month" };
    case "last-n-months": {
      const n = clampN(period.n);
      return { start: monthAdd(end, -(n - 1)), end, label: `Last ${n} months` };
    }
    case "financial-year": {
      const fyStartYear = mo >= 4 ? y : y - 1;
      const start = ym(fyStartYear, 4);
      const fyEnd = ym(fyStartYear + 1, 3);
      const endCapped = cmpYm(end, fyEnd) < 0 ? end : fyEnd;
      return {
        start,
        end: endCapped,
        label: `FY ${fyStartYear}-${String((fyStartYear + 1) % 100).padStart(2, "0")}`,
      };
    }
    case "calendar-year":
      return { start: ym(y, 1), end, label: `Calendar year ${y}` };
    case "from-beginning":
      return { start: "", end, label: "From beginning" };
  }
}

export function clampN(n: number | undefined): number {
  if (!Number.isFinite(n)) return 3;
  return Math.min(13, Math.max(2, Math.round(n as number)));
}

function sum(nums: number[]): number {
  let s = 0;
  for (const n of nums) s += n;
  return s;
}
function budgetedFor(lines: BudgetLine[], category: FlowBucket["id"]): number {
  return sum(lines.filter((l) => l.category === category).map((l) => l.budgeted || 0));
}
function memberNameOf(raw?: string | null): string {
  const name = (raw || "").trim();
  return name || "Unassigned";
}
function groupByMember(
  items: Array<{ memberName?: string | null; amount: number }>,
): MemberAmount[] {
  const map = new Map<string, number>();
  for (const item of items) {
    if (!item.amount) continue;
    const name = memberNameOf(item.memberName);
    map.set(name, (map.get(name) || 0) + item.amount);
  }
  return [...map.entries()]
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name));
}

export function computeMoneyFlow(data: FinancialData, period: FlowPeriod, now?: Date): MoneyFlow {
  const { start, end, label } = resolvePeriod(period, now);
  const fromStart = start || earliestMonth(data) || end;
  const effectiveStart = start || fromStart;

  let carryForward = 0;
  let moneyIn = 0;
  let fixedActual = 0;
  let variableActual = 0;
  let savingsActual = 0;
  const incomeBy: Array<{ memberName?: string | null; amount: number }> = [];
  const expenseBy: Array<{ memberName?: string | null; amount: number }> = [];

  for (const e of data.ledger?.entries || []) {
    const m = e.month || monthOf(e.date);
    if (!monthRe.test(m) || cmpYm(m, end) > 0) continue;
    const inPeriod = inRange(m, effectiveStart, end);
    const beforeStart = !!start && before(m, start);

    for (const p of e.postings || []) {
      const acc = getAccount(data.ledger, p.accountId);
      if (!acc) continue;
      const amt = Number(p.amount) || 0;
      const sign = p.side === "debit" ? 1 : -1;

      if (beforeStart) {
        if (acc.type === "asset") carryForward += sign * amt;
        if (acc.type === "liability") carryForward -= sign * amt;
        continue;
      }
      if (!inPeriod) continue;

      if (acc.type === "income") {
        const incomeAmt = p.side === "credit" ? amt : -amt;
        moneyIn += incomeAmt;
        incomeBy.push({ memberName: p.memberName, amount: Math.max(0, incomeAmt) });
      }
      if (acc.type === "expense") {
        const expAmt = p.side === "debit" ? amt : -amt;
        const sub = String(acc.subtype || "other");
        if (FIXED.has(sub)) fixedActual += expAmt;
        else variableActual += expAmt; // variable bucket (default)
        expenseBy.push({ memberName: p.memberName, amount: Math.max(0, expAmt) });
      }
      if (acc.type === "asset" && SAVINGS_TYPES.has(String(acc.subtype || ""))) {
        // net increase to savings/investments in period
        savingsActual += sign * amt;
      }
    }
  }

  // If no income accounts used but assets increased (e.g. opening balances migration), count cash inflows as money in.
  if (moneyIn === 0) {
    for (const e of data.ledger?.entries || []) {
      const m = e.month || monthOf(e.date);
      if (!inRange(m, effectiveStart, end)) continue;
      const hasEquityCredit = e.postings.some((p) => {
        const a = getAccount(data.ledger, p.accountId);
        return a?.type === "equity" && p.side === "credit";
      });
      const cashDebit = e.postings.find((p) => {
        const a = getAccount(data.ledger, p.accountId);
        return (
          a?.type === "asset" &&
          (a.subtype === "cash" || a.subtype === "savings") &&
          p.side === "debit"
        );
      });
      if (hasEquityCredit && cashDebit) {
        moneyIn += Number(cashDebit.amount) || 0;
        incomeBy.push({ memberName: cashDebit.memberName, amount: Number(cashDebit.amount) || 0 });
      }
    }
  }

  carryForward = Math.round(carryForward * 100) / 100;
  moneyIn = Math.round(moneyIn * 100) / 100;
  fixedActual = Math.round(fixedActual * 100) / 100;
  variableActual = Math.round(variableActual * 100) / 100;
  savingsActual = Math.round(Math.max(0, savingsActual) * 100) / 100;

  const lines = data.budgetLines || [];
  const buckets: FlowBucket[] = [
    {
      id: "fixed-spend",
      label: "Fixed spend",
      actual: fixedActual,
      budgeted: budgetedFor(lines, "fixed-spend"),
    },
    {
      id: "variable-spend",
      label: "Variable spend",
      actual: variableActual,
      budgeted: budgetedFor(lines, "variable-spend"),
    },
    {
      id: "savings-debt",
      label: "Savings & debt",
      actual: savingsActual,
      budgeted: budgetedFor(lines, "savings-debt"),
    },
  ];

  const expensesTotal = fixedActual + variableActual;
  const available = carryForward + moneyIn;
  const leftOver = Math.round((available - expensesTotal - savingsActual) * 100) / 100;

  const goals: FlowGoal[] = (data.goals || []).map((g: Goal) => ({
    id: g.id,
    name: g.name || "Goal",
    saved: Math.max(0, g.savedSoFar || 0),
    target: Math.max(0, g.targetAmount || 0),
  }));
  const totalGoalSaved = sum(goals.map((g) => g.saved));
  const savingsAssigned = Math.min(savingsActual, totalGoalSaved);
  const savingsUnassigned = Math.max(0, savingsActual - savingsAssigned);

  return {
    periodLabel: label,
    startMonth: effectiveStart,
    endMonth: end,
    carryForward,
    moneyIn,
    available,
    expensesTotal,
    buckets,
    leftOver,
    goals,
    savingsAssigned,
    savingsUnassigned,
    incomeByMember: groupByMember(incomeBy),
    expensesByMember: groupByMember(expenseBy),
  };
}
