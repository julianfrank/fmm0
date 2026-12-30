import type { IconName } from "./components/Icon";

export type Tab = "home" | "budgets" | "goals" | "coach" | "settings";

export type TabItem = { id: Tab; label: string; icon: IconName };

export const TABS: TabItem[] = [
  { id: "home", label: "Home", icon: "home" },
  { id: "budgets", label: "Budgets", icon: "wallet" },
  { id: "goals", label: "Goals", icon: "trend" },
  { id: "coach", label: "Coach", icon: "chat" },
  { id: "settings", label: "Settings", icon: "settings" },
];
