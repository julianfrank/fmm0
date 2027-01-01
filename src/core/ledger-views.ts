// src/core/ledger-views.ts
// Derived views over the canonical ledger for UI/controllers.

import type {
  Asset,
  AssetType,
  Expense,
  ExpenseCategory,
  FinancialData,
  JournalEntry,
} from "./types";
import { getAccount, monthOf } from "./ledger";

function postingMember(entry: JournalEntry) {
  const p = entry.postings.find((x) => x.memberName || x.memberId) || entry.postings[0];
  return { memberId: p?.memberId ?? null, memberName: p?.memberName ?? null };
}

export function deriveAssets(data: FinancialData): Asset[] {
  const out: Asset[] = [];
  for (const e of data.ledger?.entries || []) {
    const metaType = e.meta?.importRecordType;
    // Treat explicit asset entries, or entries that debit a non-cash asset account and credit equity/income as assets.
    const debitAsset = e.postings.find((p) => {
      const a = getAccount(data.ledger, p.accountId);
      return p.side === "debit" && a?.type === "asset";
    });
    const creditAsset = e.postings.find((p) => {
      const a = getAccount(data.ledger, p.accountId);
      return p.side === "credit" && a?.type === "asset";
    });
    // income into cash: show as asset/income row? We'll expose as asset-like "income" when meta says income.
    if (metaType === "expense") continue;
    if (
      metaType === "asset" ||
      (debitAsset && !creditAsset) ||
      (metaType === "income" && debitAsset)
    ) {
      const p = debitAsset || e.postings[0];
      const acc = p ? getAccount(data.ledger, p.accountId) : undefined;
      const type = (e.meta?.assetType ||
        acc?.subtype ||
        (acc?.id === "sys_cash" ? "cash" : "other")) as AssetType;
      const { memberId, memberName } = postingMember(e);
      out.push({
        id: e.id,
        entryId: e.id,
        name: e.memo || acc?.name || "Asset",
        type,
        value: Number(p?.amount || 0),
        note: p?.note || undefined,
        createdAt: e.date || e.createdAt,
        transactionId: e.meta?.transactionId ?? null,
        runningBalance: e.meta?.runningBalance ?? null,
        checkNumber: e.meta?.checkNumber ?? null,
        sourceFile: e.meta?.sourceFile ?? undefined,
        memberId,
        memberName,
      });
    }
  }
  return out;
}

export function deriveExpenses(data: FinancialData): Expense[] {
  const out: Expense[] = [];
  for (const e of data.ledger?.entries || []) {
    const metaType = e.meta?.importRecordType;
    const debitExp = e.postings.find((p) => {
      const a = getAccount(data.ledger, p.accountId);
      return p.side === "debit" && a?.type === "expense";
    });
    if (metaType === "asset" || metaType === "income") continue;
    if (metaType === "expense" || debitExp) {
      const p = debitExp || e.postings.find((x) => x.side === "debit") || e.postings[0];
      const acc = p ? getAccount(data.ledger, p.accountId) : undefined;
      const category = (e.meta?.category || acc?.subtype || "other") as ExpenseCategory;
      const { memberId, memberName } = postingMember(e);
      out.push({
        id: e.id,
        entryId: e.id,
        category,
        amount: Number(p?.amount || 0),
        description: e.memo || acc?.name || "Expense",
        date: (e.date || "").slice(0, 10),
        createdAt: e.createdAt || e.date,
        transactionId: e.meta?.transactionId ?? null,
        runningBalance: e.meta?.runningBalance ?? null,
        checkNumber: e.meta?.checkNumber ?? null,
        sourceFile: e.meta?.sourceFile ?? undefined,
        memberId,
        memberName,
      });
    }
  }
  return out;
}

export function ledgerMonthTotals(data: FinancialData, month: string) {
  let income = 0;
  let expenses = 0;
  let assetsEnd = 0; // net asset position up to month
  for (const e of data.ledger?.entries || []) {
    const m = e.month || monthOf(e.date);
    if (m > month) continue;
    for (const p of e.postings || []) {
      const acc = getAccount(data.ledger, p.accountId);
      if (!acc) continue;
      const amt = Number(p.amount) || 0;
      const sign = p.side === "debit" ? 1 : -1;
      // balance sheet effect
      if (acc.type === "asset") assetsEnd += sign * amt;
      if (acc.type === "liability") assetsEnd -= sign * amt; // liabilities reduce net worth
      // period income/expense (only in month)
      if (m === month) {
        if (acc.type === "income") income += p.side === "credit" ? amt : -amt;
        if (acc.type === "expense") expenses += p.side === "debit" ? amt : -amt;
      }
    }
  }
  return { income, expenses, netWorth: assetsEnd };
}
