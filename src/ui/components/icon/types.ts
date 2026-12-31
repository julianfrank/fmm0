// Icon name groups. `"box"` is the shared generic/fallback icon.

export type UiIconName =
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
  | "sun"
  | "moon"
  | "monitor"
  | "sun-horizon"
  | "box";

export type AssetIconName =
  | "cash"
  | "coins"
  | "trend"
  | "diamond"
  | "phone"
  | "car"
  | "building"
  | "flag";

export type CategoryIconName =
  | "food"
  | "bus"
  | "book"
  | "gamepad"
  | "shirt"
  | "repeat"
  | "heart"
  | "bolt";

export type IconName = UiIconName | AssetIconName | CategoryIconName;
