# AGENTS.md — Family Money Manager (fmm0)

## What this repo is
- Minimal AI‑powered family finance app. Goal: scan financial documents → produce a Monthly Networth Statement; let users add assets/expenses manually (land value, gold value, etc.). Output as a **single HTML file** with all dependencies.
- Stack: **ReactJS** frontend, single HTML bundle. AI services via **OpenRouter** (free Router + My Key). All OpenCode AI‑generated files go to `ai/`; throwaway temp files to `temp/` (add `temp/` to `.gitignore`).

## Security (non‑negotiable)
- Password ≥ 8 characters, strong guessability. Store **only in memory**; never write to disk or commit. If the user loses the password, **data is lost forever**.
- Changing password → **re‑encrypt the entire DB** (JSON + Browser DB).
- New user → **wipe the old session + OR API key**.
- `temp/` directory → gitignored.

## File layout (when scaffolded)
```
├── .gitignore        # add `temp/`
├── .prompts.md       # project plan / source of truth
├── opencode.json     # check existence before editing (see below)
├── src/
│   └── index.html    # single‑page React app
└── data/
    ├── statements.json
    ├── assets.json
    ├── expenses.json
    └── or-key.json
```
- No lockfiles, CI, or pre‑commit config present yet. When they arrive, run **`lint → typecheck → test`** in that order.

## Entry points
- Dev server: confirm exact flag once scaffolded (likely `pnpm dev` / `npm run dev`).
- Single test: `pnpm test` (or `npm test`). Integration tests may need a live SBN/API service — check docs.

## Roles & access (per family account)
| Role | Responsibility |
|---|---|
| **Admin** | Pays for the solution; decides who is Manager/User for each family account. |
| **Manager** | Subscriber role. |
| **User** | End‑user. |

## Data model (high signal)
- Files: `statements.json`, `assets.json`, `expenses.json`, `or-key.json`.
- Both JSON files **and** the Browser DB (IndexedDB) hold them, encrypted with the user's password.
- Password never stored on disk; encrypt at rest.

## Workflow (recommended order)
1. Read `.prompts.md` for the feature checklist.
2. Verify `opencode.json` / workspace config (create if missing).
3. Add `temp/` to `.gitignore`.
4. Scaffold: `pnpm init` → `pnpm add react react-dom` → build.
5. Encrypt data with password before persisting.
6. Upload JSON / scan document → decrypt → store.

## Mobile first
- Responsive layout; touch‑friendly UI.

## AI artifacts
- Keep AI‑generated outputs under `ai/`; raw temp files under `temp/`.

## Common pitfalls
- Re‑encrypt **required** on password change.
- Lost password ⇒ permanent data loss.
- Never commit `temp/` or AI output folders.

## Existing instruction files
- `.prompts.md` is the only instruction source right now. Check for `CLAUDE.md`, `.cursor/rules/`, `.cursorrules`, `.github/copilot-instructions.md`, and `opencode.json` before writing anything else.
