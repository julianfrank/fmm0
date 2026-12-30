import type { CategoryIconName } from "../types";

export const CATEGORY_PATHS: Record<CategoryIconName, React.ReactNode> = {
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
