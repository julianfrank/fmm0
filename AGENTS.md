# AGENTS.md - Family Money Manager (fmm0)

## What this repo is
- Private, offline-first family finance app for teens and their families: track assets and
  expenses, see a **Monthly Net Worth Statement**, and ask the built-in **Help Bot**
  ("Penny") about the app or money jargon.
- Stack: **React + TypeScript + Vite 5**, bundled by `vite-plugin-singlefile` into **one
  self-contained `dist/index.html`** with zero external dependencies.
- AI services (optional): **OpenRouter** free router model with the user's own API key.

## Ways of working (non-negotiable)
- **Windows + PowerShell.** Use PowerShell syntax (`Remove-Item`, `Copy-Item`, `Get-ChildItem`,
  `Get-Content`). Do not use Unix-only commands (`rm -rf`, `cp`, `cat file1 file2`, `ls -la`).
  `&&` works in pwsh 7. Chain carefully or use `;`.
- **No HTML/CSS/SVG in the repo root.** The Vite root is `src/`; the entry is
  `src/index.html`. Never copy `dist/index.html` (or any build artifact) to the root.
- **All build output goes to `dist/`** (gitignored). `dist/index.html` is the deliverable:
  JS, CSS, fonts and favicon are all inlined — no external requests, no CDN, no `src=`/`href=`
  pointing at files.
- **Source lives in `src/`** (`App.tsx`, `components/`, `utils/`, `types.ts`, `index.css`).
  Fonts live in `assets/fonts/` and are imported from `src/index.css` so Vite inlines them.
- **Checks before finishing:** `npx tsc --noEmit` and `npm run build`. Verify the bundle has
  no external refs (inspect `dist/index.html` for `src=`/`href=`/`url(` other than `data:`).
- **UI work uses the impeccable skill** (`.opencode/skills/impeccable/`): start with
  `impeccable.cmd context`, read `reference/craft-floor.md` before any UI edit, verify
  renders, run `detect --json --changed` after edits. Direction lives in `DESIGN.md` and
  product truth in `PRODUCT.md`.
- **Gitignore:** `temp/`, `node_modules/`, `dist/`, `.vite/`, `.opencode/`, `.impeccable/`.
  Throwaway files go to `temp/` (or the OS temp folder).

## Build & run
- `npm run dev` – Vite dev server (root = `src/`; add `-- --bypass-lock` if a stale Vite
  lock exists).
- `npm run build` – writes the single-file bundle to `dist/index.html`.
- `npm run preview` – serves the built bundle.
- `npx tsc --noEmit` – type check.

## Security (non-negotiable)
- Password >= 8 characters, strong guessability. **Derived via PBKDF2** (Web Crypto
  `crypto.subtle`, 100k iterations, SHA-256) each time the app unlocks. Password is
  **never stored on disk**. If the user loses the password, **data is lost forever**.
- **Changing password must re-encrypt the entire DB** (all stored JSON) with the new key.
- **New user wipes the old session + OpenRouter API key.**
- All persisted data lives encrypted in IndexedDB; the OpenRouter API key is encrypted in
  the same blob (never in source, never committed).
- `temp/` directory is gitignored.

## Key derivation (PBKDF2)
- Password -> `importKey('raw')` -> `deriveKey({ name: 'PBKDF2', salt, iterations: 100000,
  hash: 'SHA-256' }, ..., 'AES-GCM')`.
- A fixed public salt is used (secrecy comes from the password). Ciphertext + random
  12-byte IV are stored in IndexedDB. Decryption failure means wrong password.

## Data model (encrypted in browser)
- One encrypted blob `fmm0_financial_data` in IndexedDB holding:
  - `assets: Asset[]` (id, name, type, value, note, createdAt)
  - `expenses: Expense[]` (id, category, amount, description, date, createdAt)
  - `networthHistory: MonthlyNetworth[]` (month YYYY-MM, totals, networth)
  - `orKey: string | null` (OpenRouter API key)
  - `profile?: { name: string }`
- On start: password -> key -> decrypt in memory only. Missing profile data is normalized
  on load (older blobs stay readable).

## Product surface
- **Tabs:** Home (net worth statement + recent activity + history), Assets, Expenses,
  Coach (Help Bot), Settings.
- **Help Bot ("Penny"):** offline knowledge base covering app how-tos and money jargon
  (net worth, asset, budget, interest, compound interest, APR, credit score, emergency
  fund, inflation, needs vs wants, ...). If an OpenRouter key is saved, questions are
  answered by the AI with the knowledge base as fallback; failures fall back silently.
- **Settings:** display name, change password (re-encrypts), OpenRouter key, erase all
  data (full wipe -> back to setup), lock.
- **Design (see DESIGN.md):** teen-focused, warm ink/paper palette, lime accent, Bricolage
  Grotesque display + Manrope body (inlined woff2), bottom tab bar on mobile, sidebar on
  desktop, 44px+ touch targets, light + dark themes.
- **Roles & access (conceptual, local-only build):** Admin (pays / manages family account),
  Manager (subscriber), User (end-user). Not enforced client-side yet.

## Common pitfalls / reminders
- **Re-encrypt required** on password change.
- **Lost password => permanent data loss.**
- Never commit passwords or API keys.
- Do not add external URLs to the HTML/CSS (single-file, offline, no external deps).
- A stale Vite dev lock may block `npm run dev`; pass `-- --bypass-lock`.
- `.prompts.md` is a legacy prompt source; `AGENTS.md`, `PRODUCT.md` and `DESIGN.md` are
  the current instructions.
