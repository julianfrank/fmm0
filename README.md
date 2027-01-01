# Family Money Manager (FMM)

A private, offline-first money tracker for teens and families. Track assets and expenses, see a monthly net worth statement, and get plain-language help from **Coach Kanaku** — with your data encrypted on your device.

**Website:** https://julianfrank.github.io/fmm0/  
**App (PWA):** https://julianfrank.github.io/fmm0/app/

## What it does

- **Private vault** — Your data is encrypted in the browser (PBKDF2 + AES-GCM) with a password only you know. No account, no server, no sync.
- **Money basics, made clear** — Add assets and expenses, then see a simple monthly net worth statement.
- **Coach Kanaku** — Ask money questions in plain language. Uses the browser’s built-in Prompt API (on-device) as the baseline, with optional OpenRouter for better answers (your own API key).
- **Installable PWA** — Works offline after install. Built for desktop-first use and still usable on mobile.

> **Browser requirement:** FMM requires a browser with the built-in Prompt API available and ready before login/setup. If it’s not supported or the model isn’t ready, the app shows a gentle diagnostic message.

## Quick start (dev)

```powershell
npm install
npm run dev
```

Then open the local Vite URL. (Prompt API must be available in that browser.)

## Build

```powershell
npm run build
npm run preview
```

Build output goes to `dist/` (PWA: `index.html`, assets, `manifest.webmanifest`, service worker, icons).

## GitHub Pages

This repo deploys via GitHub Actions (`.github/workflows/pages.yml`):

- Landing page: `site/`
- PWA app: built from `src/` and published at `/app/`

## Security & privacy

- Password is never stored. If you lose it, encrypted data cannot be recovered.
- Data stays on the device (IndexedDB).
- No external runtime CDN dependencies.

## Docs

- `PRODUCT.md` — product truth
- `DESIGN.md` — design direction
- `AGENTS.md` — working conventions for this repo
