# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Teens (roughly 13-19) who are just starting to manage their own money: allowance, first
job, gifts, savings. They track what they own and what they spend on a phone, usually in
the evening, and want a plain-language safety net when they meet a money word they don't
know yet.

## Product Purpose

A private, offline-first money tracker that turns a teen's assets and spending into a
simple Monthly Net Worth Statement. It helps them see progress over months, understand
basic money vocabulary, and build a habit of checking in. Success means a teen can log an
asset or an expense in seconds and know exactly where they stand.

## Positioning

The app is a private, installable PWA whose data never leaves the browser: everything is
encrypted with a password the user alone knows (PBKDF2 + AES-GCM in IndexedDB). A built-in
Help Bot ("Coach Kanaku") answers questions about the app and money jargon in plain
language, using the browser's built-in Prompt API as the mandatory on-device baseline and
optionally OpenRouter (user key) for better intelligence.

## Operating Context

- Distributed as an installable Progressive Web App (PWA) built to `dist/` (static files). Portable relative paths support localhost and GitHub Pages.
- Desktop-first experience; responsive and usable on mobile.
- No server-side account, no sync. Data stays on the device (IndexedDB).
- Requires a browser with built-in Prompt API (on-device AI) available and ready before login/setup. OpenRouter (user-supplied key) is an optional "better intelligence" provider.

## Capabilities and Constraints

- Prompt API gate: no login/setup unless browser built-in Prompt API is supported and ready. Show gentle diagnostic status (unsupported vs model not ready) and "Check again".
- Password setup / unlock. Password is never stored; it is derived to a key with PBKDF2
  (100k iterations, SHA-256) and used with AES-GCM. Lost password means permanent data loss.
- Change password re-encrypts all stored data with the new key.
- Assets: add, edit, delete. Fields: name, type, value, note.
- Expenses: add, edit, delete. Fields: description, category, amount, date.
- Monthly Net Worth Statement: total assets, total expenses, net worth, per-month history.
- Help Bot ("Coach Kanaku"): chat that explains the app and money jargon. Built-in offline
  knowledge base; mandatory Prompt API on-device baseline; optional OpenRouter-powered answers
  when an API key is saved (preferred when configured).
- PWA: installable (manifest/icons/service worker), offline-capable after install, gentle update prompt, in-app install affordance when available.
- Settings: display name, change password, OpenRouter key, erase all data, lock.
- Build output: PWA `dist/` (multi-file, no CDN/external runtime deps), portable relative paths.
- Source lives under `src/`; repo root holds no HTML, CSS, or SVG.
- Future direction (post-PWA): redesign core to export WebMCP-compatible APIs, then Voice AI / ASR/TTS / chat-first hands-free UX.
- Roles/access (Admin/Manager/User per family account) remain conceptual in this
  local-only build; not enforced.

## Brand Commitments

- Friendly, encouraging, never patronising. Talks like a smart older friend, not a bank.
- Money numbers are always legible and honest; no dark patterns, no gamified streak guilt.

## Evidence on Hand

- No real user data, testimonials, or photography. All demo/help content is authored.

## Product Principles

1. Show the number first, then explain it in one plain sentence.
2. Any term a teen might not know gets a plain-language answer in one tap.
3. Security is invisible when it works: one password, everything else automatic.
4. Logging money should take under ten seconds.
5. Progress is shown month by month; one bad month is information, not failure.

## Accessibility & Inclusion

- Touch targets at least 44 px; high contrast in light and dark themes; keyboard focus
  rings; reduced-motion support.
