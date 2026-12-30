import { useCallback, useRef } from "react";
import type { Dispatch, SetStateAction } from "react";
import { storage, normalizeData, decodeExportPayload } from "../../core/storage";
import { recomputeHistory } from "../../core/networth";
import { todayISO } from "../../core/format";
import type { Asset, Expense, FinancialData, PdfExtract } from "../../core/types";
import type { ExtractedTransaction } from "../../core/pdf/types";
import type { ImportRecord } from "../types";
import { ensureMembersFromData, mergeMembersInData, renameMemberInData } from "../../core/members";

/** Persisted financial data, recomputed history, and all record mutations. */
export function useFinancialData(
  data: FinancialData | null,
  dataRef: { current: FinancialData | null },
  setData: Dispatch<SetStateAction<FinancialData | null>>,
  showToast: (message: string) => void,
) {
  // `dataRef` mirrors the latest committed state so consecutive commits in one
  // event (e.g. saving the OpenRouter key and model together) compose instead
  // of overwriting each other from the same stale render snapshot. Keep it in
  // sync if `data` ever changes outside `commit`.
  if (data !== dataRef.current) dataRef.current = data;
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());

  const commit = useCallback(
    async (updater: (d: FinancialData) => FinancialData): Promise<void> => {
      const current = dataRef.current;
      if (!current) return;
      let next = updater(current);
      next = ensureMembersFromData(next);
      next.networthHistory = recomputeHistory(next);
      dataRef.current = next;
      setData(next);
      // Serialize writes so an older slow encryption cannot overwrite a newer save.
      saveQueueRef.current = saveQueueRef.current
        .catch(() => {})
        .then(async () => {
          try {
            await storage.save(next);
          } catch {
            showToast("Could not save - your change is local only.");
          }
        });
      await saveQueueRef.current;
    },
    [dataRef, setData, showToast],
  );

  const addAsset = (a: Asset) =>
    commit((d) => ({
      ...d,
      assets: [...d.assets, { ...a, createdAt: a.createdAt || todayISO() }],
    }));
  const updateAsset = (a: Asset) =>
    commit((d) => ({ ...d, assets: d.assets.map((x) => (x.id === a.id ? a : x)) }));
  const deleteAsset = (id: string) =>
    commit((d) => ({ ...d, assets: d.assets.filter((x) => x.id !== id) }));

  const addExpense = (e: Expense) =>
    commit((d) => ({
      ...d,
      expenses: [...d.expenses, { ...e, createdAt: e.createdAt || todayISO() }],
    }));
  const updateExpense = (e: Expense) =>
    commit((d) => ({ ...d, expenses: d.expenses.map((x) => (x.id === e.id ? e : x)) }));
  const deleteExpense = (id: string) =>
    commit((d) => ({ ...d, expenses: d.expenses.filter((x) => x.id !== id) }));

  const importRecords = async (records: ImportRecord[]) => {
    if (records.length === 0) return;
    await commit((d) => {
      const assets = [...d.assets];
      const expenses = [...d.expenses];
      for (const r of records) {
        if (r.type === "asset") assets.push(r.data as Asset);
        else expenses.push(r.data as Expense);
      }
      return { ...d, assets, expenses };
    });
  };

  const saveExtract = async (
    fileName: string,
    transactions: ExtractedTransaction[],
    member?: { memberId?: string | null; memberName?: string | null },
  ): Promise<void> => {
    await commit((d) => {
      const extract: PdfExtract = {
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`,
        fileName,
        extractedAt: new Date().toISOString(),
        transactions,
        memberId: member?.memberId ?? null,
        memberName: member?.memberName ?? null,
      };
      return { ...d, extracts: [...d.extracts, extract] };
    });
  };

  const importData = async (raw: unknown): Promise<void> => {
    const decoded = await decodeExportPayload(raw);
    const normalized = normalizeData(decoded as Partial<FinancialData>);
    await commit(() => normalized);
  };

  const renameMember = async (memberId: string, friendlyName: string) => {
    await commit((d) => renameMemberInData(d, memberId, friendlyName));
  };

  const mergeMembers = async (sourceId: string, targetId: string, friendlyName?: string) => {
    await commit((d) => mergeMembersInData(d, sourceId, targetId, friendlyName));
  };

  const onRename = (name: string) => commit((d) => ({ ...d, profile: { name } }));
  const onSetOrKey = (key: string | null) => commit((d) => ({ ...d, orKey: key }));
  const onSetOrModel = (model: string | null) => commit((d) => ({ ...d, orModel: model }));
  const onSetPrimaryProvider = (provider: "openrouter" | "browser-ai" | null) =>
    commit((d) => ({ ...d, primaryProvider: provider }));

  const handleChangePassword = async (oldPw: string, newPw: string) => {
    try {
      await storage.changePassword(oldPw, newPw);
      showToast("Password changed. Data re-encrypted.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(
        msg === "WRONG_PASSWORD" ? "Current password is wrong." : "Password change failed.",
      );
    }
  };

  return {
    addAsset,
    updateAsset,
    deleteAsset,
    addExpense,
    updateExpense,
    deleteExpense,
    importRecords,
    saveExtract,
    importData,
    renameMember,
    mergeMembers,
    onRename,
    onSetOrKey,
    onSetOrModel,
    onSetPrimaryProvider,
    handleChangePassword,
  };
}
