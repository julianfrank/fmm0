# ADR 0001: Split UI from core behind a deep controller seam

- Status: accepted
- Date: 2026-03-13

## Context

The app is a React + TypeScript, Vite single-file build (`dist/index.html`) with
storage, crypto, PDF import, AI/coach, and finance logic interleaved with UI
hooks/components. We want two codebases (one repo) so UI can be swapped without
rewriting domain logic.

## Decision

- Physical layout: `src/core/` (logic) and `src/ui/` (React adapter), one repo,
  one build.
- Seam: a single React-free controller (`src/core/controller.ts`) is the deep
  module. It owns session/storage/crypto, finance mutations, PDF import, coach/AI,
  settings, and derived state (`statement`, `history`, `aiConfigured`).
- Controller shape: `subscribe()` + `getSnapshot()` (immutable snapshot) with
  cohesive sub-objects (`session`, `finance`, `sheets`, `coach`, `importExport`,
  `settings`, `browserAi`). The UI uses a thin `useSyncExternalStore` adapter
  (`src/ui/useController.ts`).
- Import rule (strict): files under `src/ui/**` may import only
  `src/core/controller` and `src/core/types`. Enforced by Oxlint
  `no-restricted-imports` in `vite.config.ts`.
- Domain vocabulary stays in `GLOSSARY.md`; controller/sub-object names are
  implementation terms (not glossary entries).

## Consequences

- UI can be replaced by reimplementing only the adapter against the controller
  interface; core logic and tests do not depend on React.
- New core capabilities must be exposed through the controller, not imported
  directly by UI.
- The seam is verified by headless controller tests (`src/core/controller.test.ts`)
  and lint/type/build gates.
