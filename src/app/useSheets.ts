import { useState } from "react";
import type { Asset, Expense } from "../types";
import type { SheetState } from "./types";

/** State and save/open/close handlers for the asset and expense bottom sheets. */
export function useSheets(
  actions: {
    addAsset: (a: Asset) => Promise<void>;
    updateAsset: (a: Asset) => Promise<void>;
    addExpense: (e: Expense) => Promise<void>;
    updateExpense: (e: Expense) => Promise<void>;
  },
  showToast: (message: string) => void,
) {
  const [assetSheet, setAssetSheet] = useState<SheetState<Asset>>({
    open: false,
    editing: null,
  });
  const [expenseSheet, setExpenseSheet] = useState<SheetState<Expense>>({
    open: false,
    editing: null,
  });

  const openAssetSheet = (editing?: Asset) =>
    setAssetSheet({ open: true, editing: editing ?? null });
  const openExpenseSheet = (editing?: Expense) =>
    setExpenseSheet({ open: true, editing: editing ?? null });
  const closeAssetSheet = () => setAssetSheet({ open: false, editing: null });
  const closeExpenseSheet = () => setExpenseSheet({ open: false, editing: null });
  const openAllowanceSheet = () =>
    setAssetSheet({
      open: true,
      editing: { id: "", name: "Allowance", type: "cash", value: 0, note: "", createdAt: "" },
    });

  const handleAssetSave = (a: Asset) => {
    if (assetSheet.editing?.id) {
      actions.updateAsset(a).catch(() => {});
      showToast("Asset updated.");
    } else {
      actions.addAsset(a).catch(() => {});
      showToast("Asset saved.");
    }
  };
  const handleExpenseSave = (e: Expense) => {
    if (expenseSheet.editing) {
      actions.updateExpense(e).catch(() => {});
      showToast("Expense updated.");
    } else {
      actions.addExpense(e).catch(() => {});
      showToast("Expense logged.");
    }
  };

  return {
    assetSheet,
    expenseSheet,
    openAssetSheet,
    openExpenseSheet,
    closeAssetSheet,
    closeExpenseSheet,
    openAllowanceSheet,
    handleAssetSave,
    handleExpenseSave,
  };
}
