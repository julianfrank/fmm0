# AGENTS.md - Family Money Manager (fmm0)

## What this repo is

- Private, offline-first family finance app for teens and their families: track assets and expenses, see a **Monthly Net Worth Statement**, and ask the built-in **Help Bot** ("Coach Kanaku") about the app or money jargon.
- Stack: **React + TypeScript + Vite 5**, built as a **Progressive Web App (PWA)** with `vite-plugin-pwa` (Workbox) into `dist/` (multi-file: `index.html` + hashed assets + `manifest.webmanifest` + service worker + icons). The app is installable and works fully offline after install.
- AI services: **Browser built-in Prompt API (on-device)** is the mandatory baseline (login is blocked until Prompt API is available and model is ready). **OpenRouter** (user's own API key) is an optional "better intelligence" provider; Coach falls back to Prompt API / offline knowledge base.

## Ways of working (non-negotiable)

- **Windows + PowerShell.** Use PowerShell syntax (`Remove-Item`, `Copy-Item`, `Get-ChildItem`, `Get-Content`). `&&` works in pwsh 7; chain carefully or use `;`. **Do not use Unix-only commands** (`rm -rf`, `cp`, `ls -la`).
- **No HTML/CSS/SVG in the repo root.** Vite root is `src/`; entry is `src/index.html`. **Never copy `dist/index.html` to the root.**
- **All build output goes to `dist/`** (gitignored). The deliverable is the **PWA `dist/` build** (multi-file): `index.html`, hashed JS/CSS/assets, `manifest.webmanifest`, service worker, and icons. Use **relative/portable paths** (`base: './'`) so it works on localhost and GitHub Pages.
- **No external runtime dependencies / no CDN.** Do not add third-party CDN scripts/styles/fonts. PWA manifest/SW/icon refs are local same-origin files.
- **Source lives in `src/`**. `src/index.html` + `src/main.tsx` boot the app; styles live in `src/index.css` and `src/styles/` (fonts, tokens, base, controls, auth, shell, lists, statement, sheets, chat, toast, import-status, review-modal, responsive, dark). PWA icons live in `src/public/icons/`.
- **UI/core seam (strict):** `src/core/` holds domain logic (storage/crypto, finance, PDF import, coach/AI, types) and exposes a single React-free deep module `src/core/controller/` (public facade `index.ts`: `subscribe/getSnapshot` + cohesive sub-objects). `src/ui/` is the React adapter. Files under `src/ui/**` may import only `src/core/controller` and `src/core/types` - enforced by Oxlint `no-restricted-imports` in `vite.config.ts`. New core capability goes through the controller; do not import core internals from UI. See `docs/adr/0001-ui-core-split.md`.
- **Prompt API gate is mandatory.** The app must block login/setup when the browser built-in Prompt API is unavailable or not ready (show a gentle diagnostic gate with "Check again"). Do not remove this gate.
- **Checks before finishing:** Run `npx tsc --noEmit` and `npm run build`. Verify the PWA build outputs `dist/manifest.webmanifest` and a service worker, and that the app has no CDN/external runtime deps.
- **UI work uses the impeccable skill** (`.opencode/skills/impeccable/`): run `impeccable.cmd context`, read `reference/craft-floor.md` before UI edits, verify renders, run `detect --json --changed` after edits.
- **Design templates:** generated with `@open-pencil` (OpenPencil `.fig` files via CLI/MCP) and `@impeccable` (craft review). Install via `bun add -g @open-pencil/cli` if `openpencil` CLI is missing.
- **Design documents:** `DESIGN.md` stays at repo root as the live design-system reference. All other design files (templates, `.fig` comps) go in `ai/design/` (create folder if missing).
- **UX research:** teen-focused UX research uses `@firecrawl-deep-research`. Depth tiers: Quick (~few min), Thorough (~10–15 min), Exhaustive (longer). Confirm depth before starting.
- Direction lives in `DESIGN.md`; product truth lives in `PRODUCT.md`.
- **Gitignore:** `temp/`, `node_modules/`, `dist/`, `.vite/`, `.opencode/`, `.impeccable/`. Throwaway files go to `temp/`.

## Build & run

- `npm run dev` – Vite dev server (root = `src/`; add `-- --bypass-lock` if a stale Vite lock exists).
- `npm run build` – writes the single-file bundle to `dist/index.html`.
- `npm run preview` – serves the built bundle.
- `npx tsc --noEmit` – type check.

## Security (non-negotiable)

- Password >= 8 characters, strong guessability. **Derived via PBKDF2** (Web Crypto `crypto.subtle`, 100k iterations, SHA-256) each time the app unlocks. Password is **never stored on disk**. If the user loses the password, **data is lost forever**.
- **Changing password must re-encrypt the entire DB** (all stored JSON) with the new key.
- **New user wipes the old session + OpenRouter API key.**
- All persisted data lives encrypted in IndexedDB; the OpenRouter API key is encrypted in the same blob (never in source, never committed).
- `temp/` directory is gitignored.

## Key derivation (PBKDF2)

- Password -> `importKey('raw')` -> `deriveKey({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, ..., 'AES-GCM')`.
- A fixed public salt is used (secrecy comes from the password). Ciphertext + random 12-byte IV are stored in IndexedDB. Decryption failure means wrong password.

## Data model (encrypted in browser)

- One encrypted blob `fmm0_financial_data` in IndexedDB holding:
  - `assets: Asset[]` (id, name, type, value, note, createdAt)
  - `expenses: Expense[]` (id, category, amount, description, date, createdAt)
  - `networthHistory: MonthlyNetworth[]` (month YYYY-MM, totals, networth)
  - `orKey: string | null` (OpenRouter API key)
  - `profile?: { name: string }`
- On start: password -> key -> decrypt in memory only. Missing profile data is normalized on load (older blobs stay readable).

## Product surface

- **Tabs:** Home (monthly net worth statement + recent activity + history), Assets, Expenses, Coach (Help Bot), Settings.
- **Help Bot ("Coach Kanaku"):** offline knowledge base covering app how-tos and money jargon (net worth, asset, budget, interest, compound interest, APR, credit score, emergency fund, inflation, needs vs wants, ...). Browser built-in Prompt API is the mandatory baseline AI; if an OpenRouter key is saved, OpenRouter is preferred for better intelligence with Prompt API/offline KB fallback.
- **Prompt API gate:** before login/setup, the app checks browser Prompt API support/readiness. If unsupported or not ready, it blocks entry with a gentle diagnostic message and "Check again" (and model download when available).
- **PWA:** installable (manifest + service worker), offline-capable after install, gentle update prompt, install affordance in UI.
- **Settings:** display name, change password (re-encrypts), OpenRouter key, erase all data (full wipe -> back to setup), lock.
- **Design (see DESIGN.md):** desktop-first (responsive), teen-focused, warm ink/paper palette, gold accent, Bricolage Grotesque display + Manrope body, sidebar on desktop / bottom tab bar on mobile, 44px+ touch targets, light + dark themes. Future direction: hands-free Voice AI / chat-first UX with WebMCP after core API export.

## Common pitfalls / reminders

- **Re-encrypt required** on password change.
- **Lost password => permanent data loss.**
- **Never commit passwords or API keys.**
- **No external runtime deps/CDN.** PWA files (manifest/sw/icons) are local same-origin.
- **Prompt API is mandatory** (gate blocks login until supported and ready).
- A stale Vite dev lock may block `npm run dev`; pass `-- --bypass-lock`.
- `.prompts.md` is a legacy prompt source; `AGENTS.md`, `PRODUCT.md` and `DESIGN.md` are the current instructions.

## Schema file (new addition)

- **FMM0.schema.ts** is the definitive source for export and import data schema. Contains:
  - Export Envelope (`ExportEnvelope` type) - encrypted JSON structure with version tag and timestamp
  - Import Payload (`ImportPayload` type) - decrypted JSON structure accepted by decode
  - JSON Schema (`FMM0FinancialDataSchema`) - downloaded via "Download JSON Schema" button
  - Export filename convention (`<profileName>-<YYYY-MMM-DD-HH-MM>.fmm0.json`)
- **KEY DESIGN NOTES**:
  - Leaf values (string/number/boolean) inside data arrays/objects are AES-GCM encrypted (base64 ciphertext)
  - Property names and nesting stay plaintext
  - Version tag is always `"1.0"` with ISO-8601 timestamp
  - Import silently drops missing keys; missing fields are filled with defaults
  - Schema describes decrypted data, NOT encrypted export format
  - Lost password = permanent data loss (key derived from password only)

## Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at https://viteplus.dev/guide/.

## Built-in Commands vs Scripts

`vp <name>` runs a built-in command. `vp run <name>` runs a `package.json` script or a `vite.config.ts` task. Scripts cannot overwrite built-ins, so `vp dev` and `vp run dev` may do different things. Check `package.json` and `vite.config.ts` first, and run `vp run <name>` when the project defines a script or task with that name.

## Imports

Import `defineConfig` from `vite-plus` in `vite.config.ts`. Import test APIs (`describe`, `it`/`test`, `expect`, `vi`, hooks) from `vite-plus/test`, not from `vitest` or `@jest/globals`. A single `vite-plus` install provides them; `vp test` resolves its bundled Vitest 5 even if `vitest` is not in `package.json`, so run `tsc` and `vp lint` to catch leftover `vitest` imports that npm hoisting masks.

- Keep test configuration in the `test` block of `vite.config.ts` and remove `vitest.config.*` — Vitest loads `vitest.config.*` before `vite.config.ts` and ignores `test` settings in `vite.config.ts` while it exists.
- Custom matchers (`expect.extend`): declare methods directly on `interface Matchers<R extends void | Promise<void> = void | Promise<void>, T = unknown>` inside `declare module 'vite-plus/test'` with `import 'vite-plus/test'`. Keeping `declare module 'vitest'` requires a direct `vitest` dependency pinned to Vite+'s exact bundled version. Return `R` for synchronous matchers and `Promise<void>` for asynchronous matchers. Avoid legacy `Assertion<T>` declarations that return the received type, `unknown` or `any`. Keep generic defaults identical or `tsc` reports `TS2428`.
- Register jest-dom matchers with `import '@testing-library/jest-dom/vitest'` in a file listed in `test.setupFiles` or in each test file that uses them. The root entry targets Jest. For type checking, include the TypeScript setup file in `tsconfig.json` or add `@testing-library/jest-dom/vitest` to `compilerOptions.types`. The `types` entry loads declarations only. With jest-dom `<8` or `TS2428`/`TS2320` in `node_modules` `.d.ts` files, set `skipLibCheck: true` and verify matcher types in `.ts` files with `@ts-expect-error` probes. For global test types without a direct `vitest` dependency, use `"vite-plus/test/globals"` in `tsconfig.json` `types` instead of `"vitest/globals"`.
- Migrating from Jest? Follow `node_modules/vite-plus/docs/guide/migrate-jest.md`: `vp migrate` does not convert Jest tests or config. Move `jest.config.*` into `test` in `vite.config.ts` (merge `setupFiles` + `setupFilesAfterEnv` into `test.setupFiles`), convert `jest.*` to `vi` from `vite-plus/test`, rewrite `moduleNameMapper` aliases/extension regexes (anchor with `^.*` and absolute paths), remove `'jest'` from `tsconfig` `types`, and uninstall `jest`, `ts-jest`/`babel-jest`, `@types/jest`, and `jest-environment-*`.

## Running Scripts

Run TypeScript and JavaScript files with `vpx <file>`, for example `vpx ./scripts/seed.ts --dry-run`. It handles enums, decorators, JSX, and tsconfig `paths`, so do not add `tsx` or `ts-node` to run scripts. `vpx --watch <file>` reruns the file when a file it uses changes, in place of `tsx watch`. `vp node <file>` runs plain Node.js.

## Tool Versions

Run `vp toolchain` to show versions and relationships in the active Vite+ release. Add a tool name to select part of the graph. For example, run `vp toolchain vite`. Use `--global` to ignore the local `vite-plus` package. Use `vp why <package>` to show the package-manager dependency graph.

## Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `vp check` and `vp test` to format, lint, type check and test changes.
- [ ] Check if there are `vite.config.ts` tasks or `package.json` scripts necessary for validation, run via `vp run <script>`.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.
