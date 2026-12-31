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

export function createFinanceActions(store: ControllerStore) {
  return {
    addAsset(a: Asset): Promise<void> {
      return store.commit((d) => ({
        ...d,
        assets: [...d.assets, { ...a, createdAt: a.createdAt || todayISO() }],
      }));
    },

    updateAsset(a: Asset): Promise<void> {
      return store.commit((d) => ({
        ...d,
        assets: d.assets.map((x) => (x.id === a.id ? a : x)),
      }));
    },

    deleteAsset(id: string): Promise<void> {
      return store.commit((d) => ({ ...d, assets: d.assets.filter((x) => x.id !== id) }));
    },

    addExpense(e: Expense): Promise<void> {
      return store.commit((d) => ({
        ...d,
        expenses: [...d.expenses, { ...e, createdAt: e.createdAt || todayISO() }],
      }));
    },

    updateExpense(e: Expense): Promise<void> {
      return store.commit((d) => ({
        ...d,
        expenses: d.expenses.map((x) => (x.id === e.id ? e : x)),
      }));
    },

    deleteExpense(id: string): Promise<void> {
      return store.commit((d) => ({ ...d, expenses: d.expenses.filter((x) => x.id !== id) }));
    },

    async importRecords(records: ImportRecord[]): Promise<void> {
      if (records.length === 0) return;
      await store.commit((d) => {
        const assets = [...d.assets];
        const expenses = [...d.expenses];
        for (const record of records) {
          if (record.type === "asset") assets.push(record.data as Asset);
          else expenses.push(record.data as Expense);
        }
        return { ...d, assets, expenses };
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

    /** Decode an exported file and replace all data with it. */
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

    /** Re-encrypt the whole vault with a new password. */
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
