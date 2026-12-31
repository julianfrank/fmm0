// src/core/money-flow.ts
// Pure money-flow model for the Home Sankey. No React, no DOM.

import type { BudgetLine, FinancialData, Goal } from "./types";

export type FlowPeriodKind =
  | "this-month"
  | "last-n-months"
  | "financial-year"
  | "calendar-year"
  | "from-beginning";

export interface FlowPeriod {
  kind: FlowPeriodKind;
  n?: number; // for last-n-months, 2-13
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
  startMonth: string; // YYYY-MM or "" for from-beginning
  endMonth: string; // YYYY-MM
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
const VARIABLE = new Set(["food", "clothes", "entertainment", "education", "other"]);
const INCOME_TYPES = new Set(["cash", "savings"]);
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
  const consider = (m: string) => {
    if (!monthRe.test(m)) return;
    if (!min || cmpYm(m, min) < 0) min = m;
  };
  for (const a of data.assets) consider((a.createdAt || "").slice(0, 7));
  for (const e of data.expenses) consider((e.date || "").slice(0, 7));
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
      const start = monthAdd(end, -(n - 1));
      return { start, end, label: `Last ${n} months` };
    }
    case "financial-year": {
      // FY starts April. Jan-Mar belong to FY starting previous April.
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

  const incomeAssets = data.assets
    .filter((a) => INCOME_TYPES.has(a.type))
    .filter((a) => inRange((a.createdAt || "").slice(0, 7), effectiveStart, end));
  const moneyIn = sum(incomeAssets.map((a) => a.value || 0));
  const incomeByMember = groupByMember(
    incomeAssets.map((a) => ({ memberName: a.memberName, amount: a.value || 0 })),
  );

  // Carry forward = net worth before period start. "From beginning" has no prior period.
  let carryForward = 0;
  if (start) {
    const assetsBefore = sum(
      data.assets
        .filter((a) => before((a.createdAt || "").slice(0, 7), start))
        .map((a) => a.value || 0),
    );
    const expensesBefore = sum(
      data.expenses
        .filter((e) => before((e.date || "").slice(0, 7), start))
        .map((e) => e.amount || 0),
    );
    carryForward = assetsBefore - expensesBefore;
  }

  const periodExpenses = data.expenses.filter((e) =>
    inRange((e.date || "").slice(0, 7), effectiveStart, end),
  );
  const fixedActual = sum(
    periodExpenses.filter((e) => FIXED.has(e.category)).map((e) => e.amount || 0),
  );
  const variableActual = sum(
    periodExpenses.filter((e) => VARIABLE.has(e.category)).map((e) => e.amount || 0),
  );
  const expensesByMember = groupByMember(
    periodExpenses
      .filter((e) => FIXED.has(e.category) || VARIABLE.has(e.category))
      .map((e) => ({ memberName: e.memberName, amount: e.amount || 0 })),
  );
  // Savings/debt: savings/investments assets added in period (money set aside).
  // (Do not re-add housing/transport expenses; BudgetsTab does, but that double-counts with fixed spend.)
  const savingsActual = sum(
    data.assets
      .filter((a) => SAVINGS_TYPES.has(a.type))
      .filter((a) => inRange((a.createdAt || "").slice(0, 7), effectiveStart, end))
      .map((a) => a.value || 0),
  );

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
  const leftOver = available - expensesTotal - savingsActual;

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
    incomeByMember,
    expensesByMember,
  };
}
