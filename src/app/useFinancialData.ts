import { useCallback } from "react";
import type { Dispatch, SetStateAction } from "react";
import { storage } from "../utils/storage";
import { recomputeHistory } from "../utils/networth";
import { todayISO } from "../utils/format";
import type { Asset, Expense, FinancialData } from "../types";
import type { ImportRecord } from "./types";

/** Persisted financial data, recomputed history, and all record mutations. */
export function useFinancialData(
  data: FinancialData | null,
  setData: Dispatch<SetStateAction<FinancialData | null>>,
  showToast: (message: string) => void,
) {
  const commit = useCallback(
    async (updater: (d: FinancialData) => FinancialData): Promise<void> => {
      if (!data) return;
      const next = updater(data);
      next.networthHistory = recomputeHistory(next);
      setData(next);
      try {
        await storage.save(next);
      } catch {
        showToast("Could not save — your change is local only.");
      }
    },
    [data, showToast],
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

  const onRename = (name: string) => commit((d) => ({ ...d, profile: { name } }));
  const onSetOrKey = (key: string | null) => commit((d) => ({ ...d, orKey: key }));
  const onSetOrModel = (model: string | null) => commit((d) => ({ ...d, orModel: model }));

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
    onRename,
    onSetOrKey,
    onSetOrModel,
    handleChangePassword,
  };
}
