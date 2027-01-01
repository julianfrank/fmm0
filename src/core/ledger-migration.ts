// src/core/ledger-migration.ts
import {
  uid,
  type Asset,
  type Expense,
  type FinancialData,
  type Ledger,
  type JournalEntry,
} from "./types";
import { todayISO } from "./format";
import {
  accountForAssetType,
  accountForExpenseCategory,
  defaultAccounts,
  emptyLedger,
  ensureAccount,
  ensureLedgerBalanced,
  makeEntry,
  monthOf,
  SYSTEM_ACCOUNTS,
} from "./ledger";

type V1Like = Partial<FinancialData> & {
  assets?: any[];
  expenses?: any[];
  ledger?: Ledger;
};

function asString(v: unknown): string {
  if (typeof v === "string") return v;
  if (v == null) return "";
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  return "";
}
function asNumber(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

export function migrateV1ToLedger(data: V1Like | null | undefined): FinancialData {
  const base: FinancialData = {
    ledger: emptyLedger(),
    networthHistory: Array.isArray(data?.networthHistory) ? (data!.networthHistory as any) : [],
    extracts: Array.isArray(data?.extracts) ? (data!.extracts as any) : [],
    goals: Array.isArray(data?.goals) ? (data!.goals as any) : [],
    budgetLines: Array.isArray(data?.budgetLines) ? (data!.budgetLines as any) : [],
    members: Array.isArray((data as any)?.members) ? ((data as any).members as any) : [],
    orKey: (data as any)?.orKey ?? null,
    profile: (data as any)?.profile ?? { name: "" },
    orModel: (data as any)?.orModel ?? null,
    primaryProvider: (data as any)?.primaryProvider ?? null,
  };

  // If already has a v1.1 ledger with entries (or explicitly ledger-shaped with no legacy arrays), normalize it.
  const hasLedger = !!(
    data?.ledger &&
    Array.isArray((data.ledger as any).accounts) &&
    Array.isArray((data.ledger as any).entries)
  );
  const hasLegacy =
    (Array.isArray((data as any)?.assets) && (data as any).assets.length > 0) ||
    (Array.isArray((data as any)?.expenses) && (data as any).expenses.length > 0);
  if (hasLedger && (!hasLegacy || ((data as any).ledger.entries || []).length > 0)) {
    base.ledger = {
      accounts: (data.ledger as any).accounts.length
        ? (data.ledger as any).accounts
        : defaultAccounts(),
      entries: (data.ledger as any).entries,
    };
    for (const a of defaultAccounts()) ensureAccount(base.ledger, a);
    base.ledger = ensureLedgerBalanced(base.ledger);
    return base;
  }

  const ledger = emptyLedger();
  const assets = Array.isArray(data?.assets) ? (data!.assets as any[]) : [];
  const expenses = Array.isArray(data?.expenses) ? (data!.expenses as any[]) : [];

  for (const a of assets) {
    const amount = asNumber(a?.value);
    if (!(amount > 0)) continue;
    const assetType = (asString(a?.type) || "other") as Asset["type"];
    const assetAccount = accountForAssetType(ledger, assetType);
    const date = asString(a?.createdAt) || new Date().toISOString();
    const entry: JournalEntry = makeEntry({
      id: asString(a?.id) || uid(),
      date: date.slice(0, 10) || date,
      month: monthOf(date),
      memo: asString(a?.name) || "Asset",
      source: "migration",
      createdAt: asString(a?.createdAt) || new Date().toISOString(),
      postings: [
        {
          accountId: assetAccount.id,
          amount,
          side: "debit",
          note: asString(a?.note) || null,
          memberId: a?.memberId ?? null,
          memberName: a?.memberName ?? null,
        },
        {
          accountId: SYSTEM_ACCOUNTS.openingBalances,
          amount,
          side: "credit",
          note: "Opening balance",
        },
      ],
      meta: {
        importRecordType: "asset",
        assetType,
        sourceFile: a?.sourceFile ?? null,
        transactionId: a?.transactionId ?? null,
        checkNumber: a?.checkNumber ?? null,
        runningBalance: typeof a?.runningBalance === "number" ? a.runningBalance : null,
      },
    });
    ledger.entries.push(entry);
  }

  for (const e of expenses) {
    const amount = asNumber(e?.amount);
    if (!(amount > 0)) continue;
    const category = (asString(e?.category) || "other") as Expense["category"];
    const expAccount = accountForExpenseCategory(ledger, category);
    const date = asString(e?.date) || asString(e?.createdAt) || todayISO();
    const entry: JournalEntry = makeEntry({
      id: asString(e?.id) || uid(),
      date: date.slice(0, 10) || date,
      month: monthOf(date),
      memo: asString(e?.description) || "Expense",
      source: "migration",
      createdAt: asString(e?.createdAt) || new Date().toISOString(),
      postings: [
        {
          accountId: expAccount.id,
          amount,
          side: "debit",
          note: asString(e?.description) || null,
          memberId: e?.memberId ?? null,
          memberName: e?.memberName ?? null,
        },
        { accountId: SYSTEM_ACCOUNTS.cash, amount, side: "credit", note: "Paid from cash" },
      ],
      meta: {
        importRecordType: "expense",
        category,
        sourceFile: e?.sourceFile ?? null,
        transactionId: e?.transactionId ?? null,
        checkNumber: e?.checkNumber ?? null,
        runningBalance: typeof e?.runningBalance === "number" ? e.runningBalance : null,
      },
    });
    ledger.entries.push(entry);
  }

  base.ledger = ensureLedgerBalanced(ledger);
  return base;
}

export function isV11Data(d: any): boolean {
  return (
    !!d &&
    typeof d === "object" &&
    !!d.ledger &&
    Array.isArray(d.ledger.accounts) &&
    Array.isArray(d.ledger.entries)
  );
}
