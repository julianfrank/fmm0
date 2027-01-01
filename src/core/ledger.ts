// src/core/ledger.ts
// Double-entry ledger engine (canonical). Pure, deterministic, offline-first.

import { todayISO } from "./format";
import {
  uid,
  type Account,
  type AccountType,
  type JournalEntry,
  type Ledger,
  type Posting,
  type PostingSide,
  type AssetType,
  type ExpenseCategory,
} from "./types";

export const SYSTEM_ACCOUNTS = {
  cash: "sys_cash",
  openingBalances: "sys_opening_balances",
  unknownAsset: "sys_unknown_asset",
  unknownLiability: "sys_unknown_liability",
  unknownIncome: "sys_unknown_income",
  unknownExpense: "sys_unknown_expense",
  unknownEquity: "sys_unknown_equity",
} as const;

const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  food: "Food",
  transport: "Transport",
  education: "Education",
  entertainment: "Entertainment",
  clothes: "Clothes",
  subscriptions: "Subscriptions",
  health: "Health",
  housing: "Housing",
  utilities: "Utilities",
  other: "Other",
};

const ASSET_TYPE_LABELS: Record<AssetType, string> = {
  cash: "Cash",
  savings: "Savings",
  investments: "Investments",
  gold: "Gold",
  electronics: "Electronics",
  vehicle: "Vehicle",
  land: "Land",
  building: "Building",
  other: "Other Assets",
};

export function monthOf(date: string): string {
  const m = (date || "").slice(0, 7);
  return /^\d{4}-\d{2}$/.test(m) ? m : todayISO().slice(0, 7);
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function isBalanced(postings: Posting[]): boolean {
  let debit = 0;
  let credit = 0;
  for (const p of postings) {
    const amt = round2(Number(p.amount) || 0);
    if (p.side === "debit") debit += amt;
    else credit += amt;
  }
  return round2(debit - credit) === 0;
}

export function entryTotals(entry: JournalEntry): { debit: number; credit: number } {
  let debit = 0;
  let credit = 0;
  for (const p of entry.postings || []) {
    const amt = round2(Number(p.amount) || 0);
    if (p.side === "debit") debit += amt;
    else credit += amt;
  }
  return { debit: round2(debit), credit: round2(credit) };
}

export function normalSide(type: AccountType): PostingSide {
  return type === "asset" || type === "expense" ? "debit" : "credit";
}

function accountIdFor(prefix: string, key: string): string {
  return `${prefix}_${key.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`;
}

export function defaultAccounts(): Account[] {
  const base: Account[] = [
    { id: SYSTEM_ACCOUNTS.cash, name: "Cash", type: "asset", subtype: "cash", system: true },
    {
      id: SYSTEM_ACCOUNTS.openingBalances,
      name: "Opening Balances",
      type: "equity",
      subtype: "opening",
      system: true,
    },
    {
      id: SYSTEM_ACCOUNTS.unknownAsset,
      name: "Unknown Asset",
      type: "asset",
      subtype: "unknown",
      system: true,
    },
    {
      id: SYSTEM_ACCOUNTS.unknownLiability,
      name: "Unknown Liability",
      type: "liability",
      subtype: "unknown",
      system: true,
    },
    {
      id: SYSTEM_ACCOUNTS.unknownIncome,
      name: "Unknown Income",
      type: "income",
      subtype: "unknown",
      system: true,
    },
    {
      id: SYSTEM_ACCOUNTS.unknownExpense,
      name: "Unknown Expense",
      type: "expense",
      subtype: "unknown",
      system: true,
    },
    {
      id: SYSTEM_ACCOUNTS.unknownEquity,
      name: "Unknown Discrepancy",
      type: "equity",
      subtype: "unknown",
      system: true,
    },
  ];
  for (const [key, label] of Object.entries(EXPENSE_CATEGORY_LABELS) as [
    ExpenseCategory,
    string,
  ][]) {
    base.push({
      id: accountIdFor("exp", key),
      name: label,
      type: "expense",
      subtype: key,
      system: true,
    });
  }
  for (const [key, label] of Object.entries(ASSET_TYPE_LABELS) as [AssetType, string][]) {
    if (key === "cash") continue; // sys_cash covers cash
    base.push({
      id: accountIdFor("asset", key),
      name: label,
      type: "asset",
      subtype: key,
      system: true,
    });
  }
  // A generic income account for manual income.
  base.push({
    id: "inc_general",
    name: "Income",
    type: "income",
    subtype: "general",
    system: true,
  });
  return base;
}

export function emptyLedger(): Ledger {
  return { accounts: defaultAccounts(), entries: [] };
}

export function ensureAccount(
  ledger: Ledger,
  spec: Omit<Account, "id"> & { id?: string },
): Account {
  const existing = ledger.accounts.find(
    (a) =>
      a.id === spec.id ||
      (a.type === spec.type &&
        a.name.toLowerCase() === spec.name.toLowerCase() &&
        (a.subtype ?? null) === (spec.subtype ?? null)),
  );
  if (existing) return existing;
  const acc: Account = { id: spec.id || uid(), ...spec };
  ledger.accounts.push(acc);
  return acc;
}

export function getAccount(ledger: Ledger, id: string): Account | undefined {
  return ledger.accounts.find((a) => a.id === id);
}

export function accountForExpenseCategory(ledger: Ledger, category: ExpenseCategory): Account {
  const id = accountIdFor("exp", category);
  return ensureAccount(ledger, {
    id,
    name: EXPENSE_CATEGORY_LABELS[category] || category,
    type: "expense",
    subtype: category,
    system: true,
  });
}

export function accountForAssetType(ledger: Ledger, type: AssetType): Account {
  if (type === "cash")
    return ensureAccount(ledger, {
      id: SYSTEM_ACCOUNTS.cash,
      name: "Cash",
      type: "asset",
      subtype: "cash",
      system: true,
    });
  const id = accountIdFor("asset", type);
  return ensureAccount(ledger, {
    id,
    name: ASSET_TYPE_LABELS[type] || type,
    type: "asset",
    subtype: type,
    system: true,
  });
}

export function unknownAccountForType(ledger: Ledger, type: AccountType): Account {
  const map: Record<AccountType, string> = {
    asset: SYSTEM_ACCOUNTS.unknownAsset,
    liability: SYSTEM_ACCOUNTS.unknownLiability,
    income: SYSTEM_ACCOUNTS.unknownIncome,
    expense: SYSTEM_ACCOUNTS.unknownExpense,
    equity: SYSTEM_ACCOUNTS.unknownEquity,
  };
  const found = getAccount(ledger, map[type]);
  if (found) return found;
  return ensureAccount(ledger, {
    id: map[type],
    name: `Unknown ${type}`,
    type,
    subtype: "unknown",
    system: true,
  });
}

function normalizePosting(p: Posting): Posting {
  return {
    accountId: p.accountId,
    amount: round2(Math.abs(Number(p.amount) || 0)),
    side: p.side === "credit" ? "credit" : "debit",
    note: p.note ?? null,
    memberId: p.memberId ?? null,
    memberName: p.memberName ?? null,
  };
}

export function makeEntry(
  partial: Omit<JournalEntry, "id" | "month" | "createdAt" | "postings"> & {
    id?: string;
    month?: string;
    createdAt?: string;
    postings: Posting[];
  },
): JournalEntry {
  const date = partial.date || todayISO();
  return {
    id: partial.id || uid(),
    date,
    month: partial.month || monthOf(date),
    memo: partial.memo || "",
    source: partial.source || "manual",
    postings: (partial.postings || [])
      .map(normalizePosting)
      .filter((p) => p.amount > 0 && p.accountId),
    createdAt: partial.createdAt || new Date().toISOString(),
    meta: partial.meta,
  };
}

export function validateLedger(ledger: Ledger): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  const accountIds = new Set((ledger.accounts || []).map((a) => a.id));
  for (const e of ledger.entries || []) {
    if (!e.postings || e.postings.length < 2)
      errors.push(`Entry ${e.id} must have at least 2 postings.`);
    for (const p of e.postings || []) {
      if (!accountIds.has(p.accountId))
        errors.push(`Entry ${e.id} references missing account ${p.accountId}.`);
      if (!(Number(p.amount) > 0)) errors.push(`Entry ${e.id} has non-positive posting amount.`);
    }
    if (!isBalanced(e.postings || [])) {
      const t = entryTotals(e);
      errors.push(`Entry ${e.id} is unbalanced (debit ${t.debit} != credit ${t.credit}).`);
    }
  }
  return { ok: errors.length === 0, errors };
}

/** Ensure every month that has entries is balanced. Adds visible Unknown reconciliation entries. */
export function reconcileLedger(ledger: Ledger): { ledger: Ledger; changes: JournalEntry[] } {
  const next: Ledger = {
    accounts: [...(ledger.accounts || [])],
    entries: [...(ledger.entries || [])],
  };
  // ensure system accounts exist
  for (const a of defaultAccounts()) ensureAccount(next, a);

  const changes: JournalEntry[] = [];
  const months = Array.from(
    new Set(next.entries.map((e) => e.month || monthOf(e.date)).filter(Boolean)),
  ).sort();

  // First pass: fix individually unbalanced entries by adding an offset posting.
  for (let i = 0; i < next.entries.length; i++) {
    const e = next.entries[i];
    const postings = (e.postings || [])
      .map(normalizePosting)
      .filter((p) => p.amount > 0 && p.accountId);
    if (postings.length === 0) continue;
    const t = entryTotals({ ...e, postings });
    const diff = round2(t.debit - t.credit);
    if (diff === 0) {
      if (postings !== e.postings) next.entries[i] = { ...e, postings };
      continue;
    }
    // Add an offset posting to Unknown Equity/Discrepancy.
    const unknown = unknownAccountForType(next, "equity");
    const offset: Posting = {
      accountId: unknown.id,
      amount: Math.abs(diff),
      side: diff > 0 ? "credit" : "debit",
      note: "Auto-balance unbalanced entry",
    };
    next.entries[i] = {
      ...e,
      postings: [...postings, offset],
      meta: { ...e.meta, reconciledMonth: e.month },
    };
  }

  // Second pass: month-level balancing (should already hold, but enforce deterministically).
  for (const month of months) {
    const monthEntries = next.entries.filter((e) => (e.month || monthOf(e.date)) === month);
    let debit = 0;
    let credit = 0;
    for (const e of monthEntries) {
      const t = entryTotals(e);
      debit = round2(debit + t.debit);
      credit = round2(credit + t.credit);
    }
    const diff = round2(debit - credit);
    if (diff === 0) continue;
    // Determine which unknown account to use: if debits > credits, need credit; use Unknown Income (credit-normal) as a generic balancing account.
    const unknown =
      diff > 0 ? unknownAccountForType(next, "income") : unknownAccountForType(next, "expense");
    const entry = makeEntry({
      date: `${month}-28`,
      month,
      memo: `Auto-balance discrepancy for ${month}`,
      source: "reconciliation",
      postings: [
        {
          accountId: unknown.id,
          amount: Math.abs(diff),
          side: diff > 0 ? "credit" : "debit",
          note: "Monthly statement discrepancy",
        },
        {
          accountId: unknownAccountForType(next, "equity").id,
          amount: Math.abs(diff),
          side: diff > 0 ? "debit" : "credit",
          note: "Balancing counter-posting",
        },
      ],
      meta: { reconciledMonth: month },
    });
    // The entry above is balanced by construction.
    next.entries.push(entry);
    changes.push(entry);
  }

  return { ledger: next, changes };
}

export function ensureLedgerBalanced(ledger: Ledger): Ledger {
  return reconcileLedger(ledger).ledger;
}
