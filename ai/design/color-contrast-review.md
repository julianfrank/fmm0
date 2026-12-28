# Color scheme review — Design doc

Scope: contrast audit of the Family Money Manager color system
(root: `src/index.css` + `src/styles/*`, live reference: `DESIGN.md`).
Updated `DESIGN.md` and the modular stylesheets match.

## Problem

Asset/expense entry rows, statement card, and Coach Kanaku chat bubbles had low-contrast
color pairs that fall below WCAG AA (4.5:1) on at least one theme:

- Red/green status text (`#f87171`, `#16a34a`, `#ef4444`) on off-white cards.
- White (`#fff`) on lime accent `#a3e467` (primary buttons, chips, active nav,
  chat user bubbles) — text is light, background is light.
- Statement card kept its light green gradient in dark mode while text inverted
  to light-on-light.

## Tokens added/changed

- Added `--on-accent: #2d2a2e` (dark text safe on lime accent) in light and dark.
- `--muted` unchanged (`#6b6375` light / `#9ca3af` dark).

## Fixed pairs (light → dark where applicable)

| Element                     | Before                                  | After                                                                                                                                                                                         |
| --------------------------- | --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.btn-primary` color        | `#fff`                                  | `var(--on-accent)`                                                                                                                                                                            |
| `.btn-danger` bg            | `#f87171`                               | `#dc2626`                                                                                                                                                                                     |
| `.chip-active` color        | `#fff`                                  | `var(--on-accent)`                                                                                                                                                                            |
| `.bubble.user` color        | `#fff`                                  | `var(--on-accent)`                                                                                                                                                                            |
| `.form-error` color         | `#ef4444`                               | `#b91c1c`                                                                                                                                                                                     |
| `.form-msg.ok` color        | `#16a34a`                               | `#15803d`                                                                                                                                                                                     |
| `.form-msg.err` color       | `#ef4444`                               | `#b91c1c`                                                                                                                                                                                     |
| `.list-amount.negative`     | `#f87171`                               | `#b91c1c`                                                                                                                                                                                     |
| `.statement-delta.up`       | `#16a34a`                               | `#15803d`                                                                                                                                                                                     |
| `.statement-delta.down`     | `#ef4444`                               | `#b91c1c`                                                                                                                                                                                     |
| `.amount-out`               | `#dc2626`                               | `#b91c1c`                                                                                                                                                                                     |
| `.amount-in`                | `#16a34a`                               | `#15803d`                                                                                                                                                                                     |
| `.statement` dark mode      | light gradient stays                    | dark gradient (`#1c2415` → `#16171d`), border `#6a9a3a`                                                                                                                                       |
| `.btn-secondary:hover` dark | light purple stays                      | `var(--border)`                                                                                                                                                                               |
| Dark-mode status colors     | dark reds/greens on dark bg (regressed) | light tints in dark mode: errors/negative `#f87171`, positive `#4ade80` (overrides for `.form-error`, `.form-msg.*`, `.list-amount.negative`, `.statement-delta.*`, `.amount-out/.amount-in`) |
| `.bubble.assistant`         | paper-on-card, no boundary              | `var(--paper)` bg + `1px` border + explicit `color: var(--ink)`                                                                                                                               |
| `.chip` / `.chip-chip`      | inherited text color                    | explicit `color: var(--ink)`                                                                                                                                                                  |

Decorative chips (`#eaf7d9`/`#3f6212`, `#ececef`/`#57535f`) and strength bars
(`#f87171`/`#facc15`/`#a3e467`) were verified as non-text fills and kept.

## Verification

- `npx tsc --noEmit` passes.
- `npm run build` passes; `dist/index.html` stays a single self-contained file
  (3,333.04 kB, gzip 992.39 kB), zero external `<script src=` / `<link href=` /
  `<img src=` references.
- Color tokens updated in `DESIGN.md` (color tokens table, buttons, forms, chips,
  statement card).
