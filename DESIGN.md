# Family Money Manager — Design System

## Visual Direction

**Audience:** Teens and families managing money. Warm, approachable, and clear.  
**Platform priority:** Desktop-first, responsive (works well on mobile).  
**Delivery:** Installable PWA (offline-capable after install), local-first data, no CDN/external runtime deps.

**Current direction update (2026-04):**

- Desktop-first layout priority; keep responsive shell (sidebar desktop, bottom nav mobile).
- PWA install/offline is a core capability (manifest, icons, service worker, gentle update prompt).
- Browser built-in Prompt API is mandatory before login/setup; show a gentle diagnostic gate when unavailable/not ready.
- Future direction (post-PWA): core APIs exported for WebMCP compatibility, then Voice AI (ASR/TTS) + chat-first hands-free UX.

**Palette:**

- **Ink:** `#2d2a2e` (dark charcoal for primary text on light backgrounds)
- **Paper:** `#faf9f7` (off‑white, low‑contrast warm base)
- **Muted:** `#6b6375` (desaturated purple for secondary text/meta)
- **Accent:** `#a3e467` (lime‑green for primary actions, highlights)
- **Accent Hover:** `#8fbc59` slightly darker lime on hover
- **Border:** `#e5e4e7` (light gray for dividers, inputs, borders)
- **Card:** `#ffffff` (white cards with subtle shadow)
- **Shadow:** `0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)` (light elevation)

**Dark mode** (prefers-color-scheme: dark):

- Ink ↔ Paper invert: `--ink: #faf9f7; --paper: #2d2a2e`
- Muted: `#9ca3af`
- Border: `#2e303a`
- Card: `#16171d`
- Shadow adjusted for dark canvas

## Typography

**Font families (bundled local WOFF2, no external requests):**

- **Display:** _Bricolage Grotesque_ - used for headings, labels, bold UI text.
- **Body:** _Manrope_ - used for interface body text, inputs, captions.

Both fonts are loaded via `@font-face` with latin and latin-ext unicode-ranges and bundled locally by Vite (no CDN).

**Type scale (rem units):**

- `h1`: 1.5rem (Bricolage Grotesque, weight 600)
- `h2`: 1.25rem
- `h3`: 1.125rem
- `h4`: 1rem
- Body/text: inherits from `html` (`line-height: 1.5`)
- Caption / meta: 0.8125rem
- Button text: 0.875rem
- Form labels: 0.875rem

## Color Tokens (CSS `:root` variables)

All colors live in `:root` variables so they adapt to dark mode via media query.

| Variable         | Light                                 | Dark                                  |
| ---------------- | ------------------------------------- | ------------------------------------- |
| `--ink`          | `#2d2a2e`                             | `#faf9f7`                             |
| `--paper`        | `#faf9f7`                             | `#2d2a2e`                             |
| `--muted`        | `#6b6375`                             | `#9ca3af`                             |
| `--accent`       | `#a3e467`                             | (kept, used sparingly)                |
| `--accent-hover` | `#8fbc59`                             | —                                     |
| `--on-accent`    | `#2d2a2e`                             | `#2d2a2e`                             |
| `--border`       | `#e5e4e7`                             | `#2e303a`                             |
| `--card`         | `#ffffff`                             | `#16171d`                             |
| `--shadow`       | `0 10px 15px -3px rgb(0 0 0 / 0.1) …` | `0 10px 15px -3px rgb(0 0 0 / 0.3) …` |

## Layout & Spacing

- **max-content width:** 720px (centered with auto margins)
- **sidebar:** 240px on desktop, `display: none` below 900px → bottom tab bar appears
- **touch targets:** minimum 44px height (button min-height, list-item padding)
- **radius:** 10px globally; 8px on list/icons; 14px on auth cards
- **gap:** 0.5rem between flex items; 0.75rem vertical rhythm for sections
- **responsive:** at `max-width: 900px` sidebar collapses, `.mobile-topbar` appears above content, `.bottom-nav` fixes to screen bottom

## Components

### Buttons

```css
.btn { … }              /* base: inline-flex, min-height 44px, rounded corners */
.btn-primary { background: var(--accent); color: var(--on-accent); }
.btn-primary:hover:not(:disabled) { background: var(--accent-hover); }
.btn-secondary { background: var(--border); color: var(--ink); }
.btn-danger { background: #dc2626; color: #fff; }
.btn-ghost { color: var(--ink); background: transparent; }
```

### Form inputs

```css
input,
select,
textarea {
  width: 100%;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--card);
  color: var(--ink);
}
.field {
  margin-bottom: 0.75rem;
}
.field label {
  display: block;
  margin-bottom: 0.375rem;
}
.hint {
  font-size: 0.8125rem;
  color: var(--muted);
  margin: 0.25rem 0 0;
}
.form-error {
  color: #b91c1c;
  font-size: 0.875rem;
}
.form-msg {
  font-size: 0.8125rem;
  margin: 0.25rem 0 0;
}
.form-msg.ok {
  color: #15803d;
}
.form-msg.err {
  color: #b91c1c;
}
```

### Cards, lists, items

```css
.card { background: var(--card); border: 1px solid var(--border); border-radius: var(--radius); padding: 1.5rem; box-shadow: var(--shadow); }
.list { flex-direction: column; gap: 0.5rem; }
.list-item { padding: 0.75rem 1rem; border: 1px solid var(--border); border-radius: var(--radius); background: var(--card); }
.list-icon { width: 32px; height: 32px; border-radius: 8px; background: var(--border); color: var(--ink); }
.item-icon { same as list-icon; }
.item-value, .list-amount { font-weight: 500; white-space: nowrap; }
.item-actions { display: flex; gap: 0.25rem; }
```

### Chips (type/category selection)

```css
.chip-row { flex-wrap: wrap; gap: 0.5rem; }
.chip { inline-flex; align-items: center; gap: 0.25rem; min-height: 36px; padding: 0.375rem 0.75rem; border-radius: var(--radius); border: 1px solid var(--background); background: var(--card); cursor: pointer; }
.chip-active { background: var(--accent); color: var(--on-accent); border-color: var(--accent); }
.chip-chip { same as .chip (used in Coach suggestion chips); }
```

### Empty state

```css
.empty {
  text-align: center;
  padding: 2rem;
  color: var(--muted);
  border: 1px dashed var(--border);
  border-radius: var(--radius);
}
```

### Statement card (monthly net worth)

```css
.statement {
  border: 1px solid var(--border);
  background: linear-gradient(180deg, #f6fff0, #ffffff);
  border-radius: var(--radius);
  padding: 1.5rem;
}
.statement-delta.up {
  color: #15803d;
}
.statement-delta.down {
  color: #b91c1c;
}
@media (prefers-color-scheme: dark) {
  .statement {
    border-color: #6a9a3a;
    background: linear-gradient(180deg, #1c2415, #16171d);
  }
}
```

### Toast

```css
.toast {
  position: fixed;
  bottom: 1rem;
  left: 50%;
  transform: translateX(-50%);
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 0.75rem 1.25rem;
  font-size: 0.875rem;
  box-shadow: var(--shadow);
  z-index: 1000;
  min-width: 260px;
}
```

### Coach chat bubbles

```css
.chat-log {
  flex-direction: column;
  gap: 0.5rem;
  overflow-y: auto;
  padding: 0.5rem;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--card);
}
.bubble {
  max-width: 80%;
  padding: 0.75rem;
  border-radius: var(--radius);
  font-size: 0.875rem;
}
.bubble.user {
  align-self: flex-end;
  background: var(--accent);
  color: #fff;
}
.bubble.assistant {
  align-self: flex-start;
  background: var(--paper);
}
.typing-dots {
  display: flex;
  gap: 0.25rem;
}
.typing-dots .dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--muted);
}
```

### Responsive breakpoints

- `max-width: 900px`: sidebar hidden, mobile topbar + bottom-nav shown
- `prefers-reduced-motion: reduce`: all transitions disabled (`transition: none !important`)

## Design Rationale

- **Warm ink/paper palette** reduces visual strain versus stark white‑on‑black; the lime accent provides a energetic but not aggressive highlight suitable for a teen audience.
- **Bricolage Grotesque** as display font conveys modern optimism; **Manrope** as body font offers high legibility at small sizes with a friendly proportional design.
- **Single‑file bundle** (Vite + vite‑plugin‑singlefile) eliminates all external CDN/network dependencies — the app works fully offline, which aligns with the offline‑first, privacy‑first ethos (password‑derived encryption, data never leaves the device).
- **Two‑tier navigation** (sidebar on wide screens, bottom tab bar on mobile) follows established mobile‑desktop conventions while keeping the UI thumb‑friendly.
- **Design tokens as CSS variables** enable a single dark-mode switch (`prefers-color-scheme`) without duplicating rule sets, and provide a single source of truth for theming.
- **PBKDF2‑AES‑GCM encryption** with a user‑provided password is the core security guarantee; the UI reflects this by making lock/unlock visible, by warning that lost password = permanent data loss, and by never transmitting the key off‑device.

## History

- **Initial design:** Warm ink/paper palette, lime accent, Bricolage Grotesque + Manrope, embedded woff2 fonts, responsive sidebar/bottom-nav, PBKDF2 key‑derived encryption.
- **This document:** Captures the current state after restructure to `src/` root, addition of CRUD forms, encrypted storage, Help Bot ("Coach Kanaku"), and single‑file production build.
