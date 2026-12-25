# AGENTS.md — Family Money Manager (fmm0)

## What this repo is
- Minimal AI‑powered family finance app. Goal: scan financial documents → produce a **Monthly Networth Statement**; let users add assets/expenses manually (land value, gold value, etc.). Output as a **single HTML file** with all dependencies.
- Stack: **ReactJS** frontend, single HTML bundle. AI services via **OpenRouter** (free Router + My Key). All OpenCode AI‑generated files go to `ai/`; throwaway temp files to `temp/` (add `temp/` to `.gitignore`).

## Security (non‑negotiable)
- Password ≥ 8 characters, strong guessability. **Derived via PBKDF2** (Web Crypto `crypto.subtle`) each time the app unlocks. Password is **never stored on disk**. If the user loses the password, **data is lost forever**.
- Changing password → **re‑encrypt the entire DB** (JSON + Browser DB).
- New user → **wipe the old session + OR API key**.
- `temp/` directory → gitignored.

## Build & scaffolding (recommended)
- Use **Vite 5** with the **React template** to create a fresh project:
  ```bash
  npm create vite@latest . -- --template react   # or pnpm/create‑vite equivalent
  npm install
  # then run the build steps below
  ```
- This gives you a development server (`vite`) and a production build that can be collapsed into a **single `index.html`** (see Build step below).

## Single‑HTML bundle (how to produce)
1. **Configure Vite** to output one HTML file:
   ```js
   // vite.config.js
   export default {
     build: {
       outDir: '.',               // write files to repo root
       rollupOptions: {
         output: {
           manualChunks: {
             vendor: ['react', 'react-dom'],   // keep vendor chunk separate but still in the same HTML
           },
         },
       },
     },
   };
   ```
2. **Inline all assets as Data‑URLs** (chosen option 1). Vite can do this with `vite-plugin-asset` or by setting `limit: 0` for `assets/` files. The resulting `index.html` contains `<img src="data:image/...">`, `<link rel="stylesheet" href="data:text/css…">`, etc., making the bundle truly self‑contained.
3. Run `vite build`. The dist folder will contain a single `index.html` (and possibly a few supporting files, but the HTML references only itself).

*If you prefer a separate `assets/` folder instead of Data‑URLs, keep the folder alongside `index.html` and adjust the HTML’s `href`/`src` paths accordingly.*

## Key derivation (PBKDF2)
- The user’s password is turned into an encryption key with **PBKDF2** using the Web Crypto API:
  ```js
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits', 'deriveKey']
  );
  const encryptionKey = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: <fixed-public-salt>, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    'AES-GCM',
    false,
    ['encrypt', 'decrypt']
  );
  ```
- A **static public salt** is stored alongside the encrypted data (it is not secret; the password provides the secrecy).
- This key is used with **AES‑GCM** to encrypt/decrypt the financial JSON and the OpenRouter API key in the browser.

## Data model (encrypted in browser)
- **Files concept** (not on disk, in IndexedDB): `financials`, `assets`, `expenses`, `or-key`.
- Each value is encrypted with the PBKDF2‑derived key before being saved to IndexedDB (via `idb` wrapper or native `crypto.subtle`).
- On app start, the user enters the password → key is derived → data is decrypted in memory only.
- If the password is lost, the encrypted blobs remain but are unrecoverable.

## Roles & access (per family account)
| Role | Responsibility |
|---|---|
| **Admin** | Pays for the solution; decides who is Manager/User for each family account. |
| **Manager** | Subscriber role. |
| **User** | End‑user. |

## Mobile‑first UI
- Responsive layout using CSS Grid/Flexbox.
- Touch‑friendly tap targets (≥ 44 px).
- Media queries for handset breakpoints.

## AI‑generated artifacts
- All OpenCode‑generated code/components → `ai/`.
- Temporary files (e.g., profiling data, intermediate builds) → `temp/` and **gitignored**.

## Gitignore essentials
Add to `.gitignore` (create if missing):
```
temp/
node_modules/
dist/          # if you build elsewhere
```

## Common pitfalls / reminders
- **Re‑encrypt required** on password change.
- **Lost password ⇒ permanent data loss**.
- Never commit raw passwords or the OpenRouter API key in plain text.
- The single HTML bundle is the deliverable; keep the Vite config in `vite.config.js` for future edits.

## Existing instruction files
- `.prompts.md` is the only instruction source right now. Check for `CLAUDE.md`, `.cursor/rules/`, `.cursorrules`, `.github/copilot-instructions.md`, and `opencode.json` before writing anything else.
