# Icon set (`src/components/icon/`)

`src/components/Icon.tsx` is a one-line-style barrel re-exporting the icon component, `IconName`, and the asset/category metadata helpers, so all 12 existing imports keep working unchanged.

| File                   | Responsibility                                                                |
| ---------------------- | ----------------------------------------------------------------------------- |
| `types.ts`             | `UiIconName`, `AssetIconName`, `CategoryIconName`, and their union `IconName` |
| `paths/ui.tsx`         | UI/action glyphs plus the shared `"box"` fallback icon                        |
| `paths/assets.tsx`     | Asset-type glyphs                                                             |
| `paths/categories.tsx` | Expense-category glyphs                                                       |
| `paths/index.ts`       | Combines the three `Record`s into `PATHS: Record<IconName, React.ReactNode>`  |
| `Icon.tsx`             | 24px grid, 1.8 stroke SVG wrapper, `aria-hidden`                              |
| `asset-meta.ts`        | `ASSET_TYPE_META`, `ASSET_TYPE_OPTIONS`, `assetIcon`                          |
| `category-meta.ts`     | `CATEGORY_META`, `CATEGORY_OPTIONS`, `categoryIcon`                           |

## Extending icons

- **Add a glyph:** add the name to the matching group in `types.ts` and its JSX path block to the matching file in `paths/`. `Record<IconName, React.ReactNode>` makes any missing glyph a compile error.
- **Add a whole new group:** create `paths/<group>.tsx`, add its name union to `types.ts`, spread it into `PATHS` in `paths/index.ts`, and re-export any new helpers from `src/components/Icon.tsx`.
- **Change stroke or sizing:** edit only `icon/Icon.tsx`; all path data stays pure geometry on the 24px grid.
