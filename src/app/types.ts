import type { IconName } from "../components/Icon";
import type { Asset, Expense } from "../types";

export type Tab = "home" | "assets" | "expenses" | "coach" | "settings";
export type Screen = "loading" | "setup" | "unlock" | "ready";

export interface SheetState<T> {
  open: boolean;
  editing: T | null;
}

export type ImportRecord = { type: "expense" | "asset"; data: Expense | Asset };

export type TabItem = { id: Tab; label: string; icon: IconName };

export const TABS: TabItem[] = [
  { id: "home", label: "Home", icon: "home" },
  { id: "assets", label: "Assets", icon: "wallet" },
  { id: "expenses", label: "Expenses", icon: "receipt" },
  { id: "coach", label: "Coach", icon: "chat" },
  { id: "settings", label: "Settings", icon: "settings" },
];
