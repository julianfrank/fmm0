import { todayISO } from "../format";
import { mergeMembersInData, renameMemberInData } from "../members";
import { normalizeData } from "../storage";
import { uid, type Asset, type Expense, type FinancialData, type PdfExtract } from "../types";
import type { ImportRecord } from "./types";
import type { ControllerStore } from "./store";
import type { ExtractedTransaction } from "../pdf/types";
import {
  clearOpenRouterVerification,
  markOpenRouterVerified,
  resetAiVerification,
} from "../ai/verification";
import {
  accountForAssetType,
  accountForExpenseCategory,
  ensureLedgerBalanced,
  makeEntry,
  SYSTEM_ACCOUNTS,
} from "../ledger";

function upsertEntry(data: FinancialData, entry: any): FinancialData {
  const entries = data.ledger.entries.filter((e) => e.id !== entry.id);
  entries.push(entry);
  return { ...data, ledger: ensureLedgerBalanced({ ...data.ledger, entries }) };
}

export function createFinanceActions(store: ControllerStore) {
  return {
    addAsset(a: Asset): Promise<void> {
      return store.commit((d) => {
        const entry = makeEntry({
          id: a.id || uid(),
          date: (a.createdAt || todayISO()).slice(0, 10),
          memo: a.name || "Asset",
          source: "manual",
          createdAt: a.createdAt || new Date().toISOString(),
          postings: [
            {
              accountId: accountForAssetType(d.ledger, a.type).id,
              amount: Number(a.value) || 0,
              side: "debit",
              note: a.note ?? null,
              memberId: a.memberId ?? null,
              memberName: a.memberName ?? null,
            },
            {
              accountId: SYSTEM_ACCOUNTS.openingBalances,
              amount: Number(a.value) || 0,
              side: "credit",
              note: "Opening/source balance",
            },
          ],
          meta: {
            importRecordType: "asset",
            assetType: a.type,
            sourceFile: a.sourceFile ?? null,
            transactionId: a.transactionId ?? null,
            checkNumber: a.checkNumber ?? null,
            runningBalance: a.runningBalance ?? null,
          },
        });
        return upsertEntry(d, entry);
      });
    },

    updateAsset(a: Asset): Promise<void> {
      return this.addAsset(a);
    },

    deleteAsset(id: string): Promise<void> {
      return store.commit((d) => ({
        ...d,
        ledger: ensureLedgerBalanced({
          ...d.ledger,
          entries: d.ledger.entries.filter((e) => e.id !== id),
        }),
      }));
    },

    addExpense(e: Expense): Promise<void> {
      return store.commit((d) => {
        const entry = makeEntry({
          id: e.id || uid(),
          date: (e.date || todayISO()).slice(0, 10),
          memo: e.description || "Expense",
          source: "manual",
          createdAt: e.createdAt || new Date().toISOString(),
          postings: [
            {
              accountId: accountForExpenseCategory(d.ledger, e.category).id,
              amount: Number(e.amount) || 0,
              side: "debit",
              note: e.description ?? null,
              memberId: e.memberId ?? null,
              memberName: e.memberName ?? null,
            },
            {
              accountId: SYSTEM_ACCOUNTS.cash,
              amount: Number(e.amount) || 0,
              side: "credit",
              note: "Paid from cash",
            },
          ],
          meta: {
            importRecordType: "expense",
            category: e.category,
            sourceFile: e.sourceFile ?? null,
            transactionId: e.transactionId ?? null,
            checkNumber: e.checkNumber ?? null,
            runningBalance: e.runningBalance ?? null,
          },
        });
        return upsertEntry(d, entry);
      });
    },

    updateExpense(e: Expense): Promise<void> {
      return this.addExpense(e);
    },

    deleteExpense(id: string): Promise<void> {
      return store.commit((d) => ({
        ...d,
        ledger: ensureLedgerBalanced({
          ...d.ledger,
          entries: d.ledger.entries.filter((e) => e.id !== id),
        }),
      }));
    },

    async importRecords(records: ImportRecord[]): Promise<void> {
      if (records.length === 0) return;
      await store.commit((d) => {
        let next = d;
        for (const record of records) {
          if (record.type === "asset") {
            const a = record.data as Asset;
            const entry = makeEntry({
              id: a.id || uid(),
              date: (a.createdAt || todayISO()).slice(0, 10),
              memo: a.name || "Imported asset",
              source: "import",
              createdAt: a.createdAt || new Date().toISOString(),
              postings: [
                {
                  accountId: accountForAssetType(next.ledger, a.type).id,
                  amount: Number(a.value) || 0,
                  side: "debit",
                  note: a.note ?? null,
                  memberId: a.memberId ?? null,
                  memberName: a.memberName ?? null,
                },
                {
                  accountId: SYSTEM_ACCOUNTS.openingBalances,
                  amount: Number(a.value) || 0,
                  side: "credit",
                  note: "Imported opening/source",
                },
              ],
              meta: {
                importRecordType: "asset",
                assetType: a.type,
                sourceFile: a.sourceFile ?? null,
                transactionId: a.transactionId ?? null,
                checkNumber: a.checkNumber ?? null,
                runningBalance: a.runningBalance ?? null,
              },
            });
            next = {
              ...next,
              ledger: { ...next.ledger, entries: [...next.ledger.entries, entry] },
            };
          } else {
            const e = record.data as Expense;
            const entry = makeEntry({
              id: e.id || uid(),
              date: (e.date || todayISO()).slice(0, 10),
              memo: e.description || "Imported expense",
              source: "import",
              createdAt: e.createdAt || new Date().toISOString(),
              postings: [
                {
                  accountId: accountForExpenseCategory(next.ledger, e.category).id,
                  amount: Number(e.amount) || 0,
                  side: "debit",
                  note: e.description ?? null,
                  memberId: e.memberId ?? null,
                  memberName: e.memberName ?? null,
                },
                {
                  accountId: SYSTEM_ACCOUNTS.cash,
                  amount: Number(e.amount) || 0,
                  side: "credit",
                  note: "Imported payment",
                },
              ],
              meta: {
                importRecordType: "expense",
                category: e.category,
                sourceFile: e.sourceFile ?? null,
                transactionId: e.transactionId ?? null,
                checkNumber: e.checkNumber ?? null,
                runningBalance: e.runningBalance ?? null,
              },
            });
            next = {
              ...next,
              ledger: { ...next.ledger, entries: [...next.ledger.entries, entry] },
            };
          }
        }
        return { ...next, ledger: ensureLedgerBalanced(next.ledger) };
      });
    },

    async saveExtract(
      fileName: string,
      transactions: ExtractedTransaction[],
      member?: { memberId?: string | null; memberName?: string | null },
    ): Promise<void> {
      await store.commit((d) => {
        const extract: PdfExtract = {
          id: uid(),
          fileName,
          extractedAt: new Date().toISOString(),
          transactions,
          memberId: member?.memberId ?? null,
          memberName: member?.memberName ?? null,
        };
        return { ...d, extracts: [...d.extracts, extract] };
      });
    },

    async importData(raw: unknown, password: string): Promise<void> {
      const decoded = await store.deps.decodeExportPayload(raw, password);
      const normalized = normalizeData(decoded as Partial<FinancialData>);
      resetAiVerification();
      await store.commit(() => normalized);
    },

    renameMember(memberId: string, friendlyName: string): Promise<void> {
      return store.commit((d) => renameMemberInData(d, memberId, friendlyName));
    },
    mergeMembers(sourceId: string, targetId: string, friendlyName?: string): Promise<void> {
      return store.commit((d) => mergeMembersInData(d, sourceId, targetId, friendlyName));
    },
    onRename(name: string): Promise<void> {
      return store.commit((d) => ({ ...d, profile: { name } }));
    },
    onSetOrKey(key: string | null): Promise<void> {
      if (key?.trim()) markOpenRouterVerified();
      else clearOpenRouterVerification();
      return store.commit((d) => ({ ...d, orKey: key }));
    },
    onSetOrModel(model: string | null): Promise<void> {
      return store.commit((d) => ({ ...d, orModel: model }));
    },
    onSetPrimaryProvider(provider: "openrouter" | "browser-ai" | null): Promise<void> {
      return store.commit((d) => ({ ...d, primaryProvider: provider }));
    },

    async handleChangePassword(oldPw: string, newPw: string): Promise<void> {
      try {
        await store.deps.storage.changePassword(oldPw, newPw);
        store.showToast("Password changed. Data re-encrypted.");
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        throw new Error(
          msg === "WRONG_PASSWORD" ? "Current password is wrong." : "Password change failed.",
        );
      }
    },
  };
}

export type FinanceActions = ReturnType<typeof createFinanceActions>;
