# WebMCP Tracker

Status: **complete (A-D)** (P1 interactive mode)

## Overall goal

Introduce WebMCP tools and re-engineer core APIs so the PWA can be used by in-browser agents and is ready for a future hands-free Voice AI + chat-first UX.

## Mode

- P1 Interactive (one goal at a time, user critique/checkpoint at each stage)

## Goals

| Goal | Description                                                                    | Status                                                                |
| ---- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| A    | Track money hands-free (list/add/update/delete assets & expenses)              | Implemented                                                           |
| B    | Understand my money (net worth/statement/history/recent items + coach Q&A)     | Implemented                                                           |
| C    | Manage vault & settings (carefully scoped, sensitive actions guarded/excluded) | Implemented                                                           |
| D    | Import/review statements (confirm before import)                               | Implemented (D1 read-only status only; file/password/export excluded) |

## Goal A progress

- [x] Stage 1-6 complete

## Goal B progress

- [x] Stage 1-6 complete

## Goal C progress

- [x] Stage 1-6 complete

## Goal D progress

- [x] Stage 1: Goal selected (D next)
- [x] Stage 2: Starting states matrix (D1 accepted: read-only status only; no file/password/export)
- [x] Stage 3: Turn-by-turn role-play (accepted)
- [x] Stage 4: Variations & graceful failure (accepted; not-ready-first; actionable reason)
- [x] Stage 5: schema.json / evals.json drafted
- [x] Stage 6: Implementation + tests

## Artifacts

- `docs/webmcp/schema.goal-a.json`
- `docs/webmcp/evals.goal-a.json`
- `docs/webmcp/schema.goal-b.json`
- `docs/webmcp/evals.goal-b.json`
- `docs/webmcp/schema.goal-c.json`
- `docs/webmcp/evals.goal-c.json`
- `docs/webmcp/schema.goal-d.json`
- `docs/webmcp/evals.goal-d.json`
- `src/core/controller/webmcp.ts` (agent-safe API, not-ready-first hard rule)
- `src/core/controller/index.ts` (exposes `controller.webmcp`)
- `src/ui/WebMcpTools.tsx` (Goal A-D tools via `useWebMCP`, enabled only when ready)
- `src/ui/AppShell.tsx` (mounts WebMcpTools)
- `src/core/webmcp.test.ts`

## Notes / decisions

- 2027-01-02: User chose P1 + Goal A first. Tracker created.
- Core API seam is `src/core/controller/` (session/finance/sheets/coach/importExport/settings/browserAi). UI must use controller only.
- Future UX: hands-free Voice AI + chat-first, WebMCP-compatible core APIs.
- 2027-01-02: HARD RULE: every WebMCP tool checks Locked/Not Ready state before any other validation/action. Tools not registered when not ready.
- 2027-01-02: Goal A implemented (E1+A1). 4 tools: list/add/update/delete money items. Delete requires explicit confirmation + id only.
- 2027-01-02: Eval run attempted with OpenAI key (valid for models/chat/responses) but webmcp-evals local CLI returned "invalidated" (tool-side issue). User asked to keep .env.
- 2027-01-02: Goal B implemented. 3 read-only tools: get_money_summary, get_net_worth_history, ask_money_coach.
- 2027-01-02: Goal C implemented. Safe tools only: get_app_status, rename_profile, lock_vault(confirm=true). Excluded secrets/password/erase/export.
- 2027-01-02: Goal D implemented as D1 read-only: get_import_status. Excluded file/PDF password/export payload.

## Goal E (new)

- [ ] Stage 1/2: Scope in-app Prompt API tool-loop (uses WebMCP tool handlers)

- 2027-01-02: Goal E started (option 1). Added core tool-loop agent (\src/core/controller/agent.ts\) that uses provider via existing AI config and executes A-D tools via \controller.webmcp\. Coach.ask now tries tool-loop first, falls back to normal chatWithFallback. Tool schemas reused conceptually (compact spec list).
