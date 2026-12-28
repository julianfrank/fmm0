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

The whole app is one self-contained HTML file whose data never leaves the browser:
everything is encrypted with a password the user alone knows (PBKDF2 + AES-GCM in
IndexedDB). A built-in Help Bot answers questions about the app and money jargon in plain
language, offline by default and optionally AI-powered with the user's own OpenRouter key.

## Operating Context

- Opened as a single `dist/index.html` file in the browser (or via the Vite dev server).
- Mobile-first use on a phone; also usable on a desktop browser.
- No server, no account, no sync. Data stays on the device.
- AI features use OpenRouter ("free router" model) only when the user supplies an API key.

## Capabilities and Constraints

- Password setup / unlock. Password is never stored; it is derived to a key with PBKDF2
  (100k iterations, SHA-256) and used with AES-GCM. Lost password means permanent data loss.
- Change password re-encrypts all stored data with the new key.
- Assets: add, edit, delete. Fields: name, type, value, note.
- Expenses: add, edit, delete. Fields: description, category, amount, date.
- Monthly Net Worth Statement: total assets, total expenses, net worth, per-month history.
- Help Bot ("Coach Kanaku"): chat that explains the app and money jargon. Built-in offline
  knowledge base; optional OpenRouter-powered answers when an API key is saved.
- Settings: display name, change password, OpenRouter key, erase all data, lock.
- Single-file output: `dist/index.html` with zero external dependencies (fonts and
  favicon inlined).
- Source lives under `src/`; repo root holds no HTML, CSS, or SVG.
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
