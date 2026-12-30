import type { ExpenseCategory } from "../../../core/types";
import type { IconName } from "./types";

export const CATEGORY_META: Record<ExpenseCategory, { label: string; icon: IconName }> = {
  food: { label: "Food", icon: "food" },
  transport: { label: "Transport", icon: "bus" },
  education: { label: "School", icon: "book" },
  entertainment: { label: "Fun", icon: "gamepad" },
  clothes: { label: "Clothes", icon: "shirt" },
  subscriptions: { label: "Subs", icon: "repeat" },
  health: { label: "Health", icon: "heart" },
  housing: { label: "Home", icon: "home" },
  utilities: { label: "Bills", icon: "bolt" },
  other: { label: "Other", icon: "box" },
};

export const CATEGORY_OPTIONS: ExpenseCategory[] = [
  "food",
  "transport",
  "entertainment",
  "clothes",
  "subscriptions",
  "education",
  "health",
  "other",
];

export function categoryIcon(cat: ExpenseCategory): IconName {
  return CATEGORY_META[cat]?.icon ?? "box";
}
