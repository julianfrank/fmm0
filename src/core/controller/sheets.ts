import type { Asset, Expense } from "../types";
import type { ManualEntry } from "./types";
import type { ControllerStore } from "./store";
import type { FinanceActions } from "./finance";

export function createSheetsActions(store: ControllerStore, finance: FinanceActions) {
  return {
    openAssetSheet(editing?: Asset): void {
      store.setState({
        sheets: { ...store.getSnapshot().sheets, asset: { open: true, editing: editing ?? null } },
      });
    },

    openExpenseSheet(editing?: Expense): void {
      store.setState({
        sheets: {
          ...store.getSnapshot().sheets,
          expense: { open: true, editing: editing ?? null },
        },
      });
    },

    closeAssetSheet(): void {
      store.setState({
        sheets: { ...store.getSnapshot().sheets, asset: { open: false, editing: null } },
      });
    },

    closeExpenseSheet(): void {
      store.setState({
        sheets: { ...store.getSnapshot().sheets, expense: { open: false, editing: null } },
      });
    },

    openManualEntrySheet(initial?: ManualEntry): void {
      store.setState({
        sheets: {
          ...store.getSnapshot().sheets,
          manualEntry: { open: true, initial: initial ?? null },
        },
      });
    },

    closeManualEntrySheet(): void {
      store.setState({
        sheets: { ...store.getSnapshot().sheets, manualEntry: { open: false, initial: null } },
      });
    },

    handleAssetSave(asset: Asset): void {
      if (store.getSnapshot().sheets.asset.editing?.id) {
        void finance.updateAsset(asset).catch(() => {});
        store.showToast("Asset updated.");
      } else {
        void finance.addAsset(asset).catch(() => {});
        store.showToast("Asset saved.");
      }
    },

    handleExpenseSave(expense: Expense): void {
      if (store.getSnapshot().sheets.expense.editing) {
        void finance.updateExpense(expense).catch(() => {});
        store.showToast("Expense updated.");
      } else {
        void finance.addExpense(expense).catch(() => {});
        store.showToast("Expense logged.");
      }
    },
  };
}
