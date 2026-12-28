# Mock data fixtures

These files are **plain (unencrypted) JSON** test fixtures for Family Money Manager.

## Password (for the PDFs)

The PDF statements in this folder use password: `P@SSth3w0rd`

## JSON fixtures (for in-app import)

- `sample-1month.json` — 1 month (Dec 2026), full `FinancialData` snapshot (assets, expenses, goals, budgets, members, net worth history). ~50+ entries.
- `sample-1year.json` — 12 months (2026), full per-transaction monthly entries. ~500+ entries.
- `sample-5year.json` — 60 months (2022–2026), full per-transaction monthly entries. ~2500+ entries (stress test).

All fixtures use a consistent fictional family persona (**Kavya Rao & family**, INR) with multiple family members (Kavya, Arvind Sundaramurthy / A Sundaramurthu alias, Aarav, Meera). No real PII, no API keys.

## How to use

1. Run the app (`npm run dev`) and unlock/create a vault.
2. Go to **Settings → Import data (JSON)**.
3. Choose one of the `sample-*.json` files.
4. Confirm the import (it replaces current vault data on this device).

You can also use **Settings → Download data as JSON** to export your own data in the same shape.
