// src/components/Icon.tsx
// One authored stroke icon set (24px grid, 1.8 stroke) used across the app.

import type { AssetType, ExpenseCategory } from "../types";

export type IconName =
  | "home"
  | "wallet"
  | "receipt"
  | "chat"
  | "settings"
  | "plus"
  | "close"
  | "trash"
  | "pencil"
  | "lock"
  | "send"
  | "up"
  | "down"
  | "check"
  | "eye"
  | "eye-off"
  | "shield"
  | "sparkle"
  | "chevron-right"
  | "arrow-left"
  // asset types
  | "cash"
  | "coins"
  | "trend"
  | "diamond"
  | "phone"
  | "car"
  | "building"
  | "flag"
  | "box"
  // expense categories
  | "food"
  | "bus"
  | "book"
  | "gamepad"
  | "shirt"
  | "repeat"
  | "heart"
  | "bolt";

const PATHS: Record<IconName, React.ReactNode> = {
  home: (
    <>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5" />
      <path d="M10 21v-6h4v6" />
    </>
  ),
  wallet: (
    <>
      <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H18a2 2 0 0 1 2 2v1" />
      <rect x="3" y="7.5" width="18" height="12" rx="2.5" />
      <circle cx="16.5" cy="13.5" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  receipt: (
    <>
      <path d="M6 3h12v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21z" />
      <path d="M9 8h6M9 12h4" />
    </>
  ),
  chat: (
    <>
      <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.3A8 8 0 1 1 21 12z" />
      <path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01" strokeWidth="2.4" />
    </>
  ),
  settings: (
    <>
      <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h8M16 18h4" />
      <circle cx="16" cy="6" r="2" />
      <circle cx="10" cy="12" r="2" />
      <circle cx="14" cy="18" r="2" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  trash: (
    <>
      <path d="M4 7h16M9 7V4h6v3" />
      <path d="M6.5 7l.8 13h9.4l.8-13" />
      <path d="M10 11v6M14 11v6" />
    </>
  ),
  pencil: (
    <>
      <path d="M4 20l4.5-1L20 7.5 16.5 4 5 15.5 4 20z" />
      <path d="M13.5 7l3.5 3.5" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  send: (
    <>
      <path d="M22 2 11 13" />
      <path d="M22 2 15 22l-4-9-9-4z" />
    </>
  ),
  up: (
    <>
      <path d="M12 19V5" />
      <path d="M5 12l7-7 7 7" />
    </>
  ),
  down: (
    <>
      <path d="M12 5v14" />
      <path d="M19 12l-7 7-7-7" />
    </>
  ),
  check: <path d="M5 12l5 5L20 7" />,
  eye: (
    <>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  "eye-off": (
    <>
      <path d="M3 3l18 18" />
      <path d="M10.6 5.1A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.9A17.6 17.6 0 0 0 2 12s3.5 7 10 7c1.2 0 2.3-.2 3.3-.6" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" />
      <path d="M9 12l2 2 4-4" />
    </>
  ),
  sparkle: (
    <>
      <path d="M12 3l1.8 4.8L18.5 9.6l-4.7 1.8L12 16.2l-1.8-4.8L5.5 9.6l4.7-1.8z" />
      <path d="M19 15l.8 2.1L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.9z" />
    </>
  ),
  "chevron-right": <path d="M9 6l6 6-6 6" />,
  "arrow-left": (
    <>
      <path d="M19 12H5" />
      <path d="M12 19l-7-7 7-7" />
    </>
  ),
  cash: (
    <>
      <rect x="2.5" y="6.5" width="19" height="11" rx="2" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M6 9.5v.01M18 14.5v.01" />
    </>
  ),
  coins: (
    <>
      <ellipse cx="12" cy="6" rx="6" ry="2.5" />
      <path d="M6 6v5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V6" />
      <path d="M6 11v5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-5" />
    </>
  ),
  trend: (
    <>
      <path d="M3 17l6-6 4 4 8-8" />
      <path d="M15 7h6v6" />
    </>
  ),
  diamond: (
    <>
      <path d="M6 4h12l3 5-9 11L3 9z" />
      <path d="M3 9h18" />
    </>
  ),
  phone: (
    <>
      <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
      <path d="M11 18.5h2" />
    </>
  ),
  car: (
    <>
      <path d="M4 16v-3l2-5h12l2 5v3" />
      <rect x="3" y="16" width="18" height="3" rx="1.2" />
      <circle cx="7.5" cy="19" r="1.5" />
      <circle cx="16.5" cy="19" r="1.5" />
    </>
  ),
  building: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="1.5" />
      <path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1M10 21v-3h4v3" />
    </>
  ),
  flag: (
    <>
      <path d="M6 21V4" />
      <path d="M6 4h11l-2.5 4L17 12H6" />
    </>
  ),
  box: (
    <>
      <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" />
      <path d="M4 7.5 12 12l8-4.5M12 12v9" />
    </>
  ),
  food: (
    <>
      <path d="M6 3v18M6 3c-1.5 2-1.5 6 0 8" />
      <path d="M18 21V3c-3 1-4 4-4 7h4" />
    </>
  ),
  bus: (
    <>
      <rect x="5" y="3" width="14" height="15" rx="2.5" />
      <path d="M5 11h14M8 18v2M16 18v2M8 7h.01M16 7h.01" />
    </>
  ),
  book: (
    <>
      <path d="M4 5a2 2 0 0 1 2-2h13v18H6a2 2 0 0 1-2-2z" />
      <path d="M4 17a2 2 0 0 1 2-2h13" />
    </>
  ),
  gamepad: (
    <>
      <path d="M7 8h10a4 4 0 0 1 4 4v2a3 3 0 0 1-5.5 1.7L14 14h-4l-1.5 1.7A3 3 0 0 1 3 14v-2a4 4 0 0 1 4-4z" />
      <path d="M8 10.5v3M6.5 12h3M15 11.5h.01M17.5 13.5h.01" />
    </>
  ),
  shirt: <path d="M8 3l4 2 4-2 4 3-2 3-2-1v13H8V8L6 9 4 6z" />,
  repeat: (
    <>
      <path d="M17 2l4 4-4 4" />
      <path d="M3 11V9a4 4 0 0 1 4-4h14" />
      <path d="M7 22l-4-4 4-4" />
      <path d="M21 13v2a4 4 0 0 1-4 4H3" />
    </>
  ),
  heart: (
    <path d="M12 20.5S3.5 15.5 3.5 9.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8.5 2.5c0 6-8.5 11-8.5 11z" />
  ),
  bolt: <path d="M13 2 4 14h6l-1 8 9-12h-6z" />,
};

export function Icon({
  name,
  size = 20,
  className,
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {PATHS[name]}
    </svg>
  );
}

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

export function assetIcon(type: AssetType): IconName {
  return ASSET_TYPE_META[type]?.icon ?? "box";
}

export function categoryIcon(cat: ExpenseCategory): IconName {
  return CATEGORY_META[cat]?.icon ?? "box";
}
