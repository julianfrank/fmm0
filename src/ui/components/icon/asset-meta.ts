import type { AssetType } from "../../../core/types";
import type { IconName } from "./types";

export const ASSET_TYPE_META: Record<AssetType, { label: string; icon: IconName }> = {
  cash: { label: "Cash", icon: "cash" },
  savings: { label: "Savings", icon: "coins" },
  investments: { label: "Investments", icon: "trend" },
  gold: { label: "Gold", icon: "diamond" },
  electronics: { label: "Electronics", icon: "phone" },
  vehicle: { label: "Vehicle", icon: "car" },
  land: { label: "Land", icon: "flag" },
  building: { label: "Building", icon: "building" },
  other: { label: "Other", icon: "box" },
};

export const ASSET_TYPE_OPTIONS: AssetType[] = [
  "cash",
  "savings",
  "investments",
  "electronics",
  "gold",
  "vehicle",
  "other",
];

export function assetIcon(type: AssetType): IconName {
  return ASSET_TYPE_META[type]?.icon ?? "box";
}
