# ADR 0002: Ledger-canonical double-entry model (v1.1)

- Status: accepted
- Date: 2026-03-13

## Context

FMM stored assets/expenses as separate lists and computed net worth as assets minus expenses. The product needed a real ledger that balances credits and debits, handles monthly discrepancies, and becomes the source for net worth/analytics.

## Decision

- Make a double-entry `ledger` (accounts + journal entries + balanced postings) the canonical source of truth (schema v1.1).
- Keep no primary `assets/expenses` arrays in `FinancialData`; UI/controller use ledger-derived views.
- Auto-create system accounts (Cash, Opening Balances, category/asset-type accounts, Unknown Asset/Liability/Income/Expense/Equity).
- On every commit/load, reconcile so each month with entries is balanced; post visible reconciliation entries to Unknown accounts for discrepancies.
- Use AI (when configured) as an advisory reviewer for discrepancy reclassification; deterministic balancing is the offline guarantee.
- Export/import use schema `1.1`; v1/legacy export imports are rejected. Local stored v1-shaped data is migrated to v1.1 on load.

## Consequences

- Net worth/history/analytics derive from ledger balances.
- Discrepancies are visible (Unknown accounts) instead of hidden.
- Old export files (v1.0) must be re-exported as v1.1.
