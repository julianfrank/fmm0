import type { IconName } from "../types";
import { UI_PATHS } from "./ui";
import { ASSET_PATHS } from "./assets";
import { CATEGORY_PATHS } from "./categories";

export const PATHS: Record<IconName, React.ReactNode> = {
  ...UI_PATHS,
  ...ASSET_PATHS,
  ...CATEGORY_PATHS,
};
