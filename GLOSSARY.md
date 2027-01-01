# Glossary

## Account

A named bucket in the double-entry ledger. Types: `asset`, `liability`, `equity`, `income`, `expense`. System accounts (Cash, Opening Balances, Unknown*) are auto-created.

## Posting

One side of a journal entry: an amount applied to an account as `debit` or `credit`.

## Journal Entry

A dated, balanced set of postings (`sum(debits) == sum(credits)`). Canonical record of money movement.

## Ledger

The canonical source of truth: `accounts[] + entries[]`. Net worth, history, and analytics are derived from it.

## Unknown Account

System account used when a discrepancy cannot be classified. Auto-balance reconciliation posts to Unknown accounts so months remain balanced while the discrepancy stays visible.

## Reconciliation Entry

A system-generated journal entry (`source: "reconciliation"`) that balances a month with a discrepancy (e.g. missing statement line). May be reviewed/reclassified by AI when configured.

## Month Close / Monthly Balance

For every month that has ledger entries, total debits must equal total credits. The engine auto-reconciles discrepancies to Unknown accounts (deterministic, offline). AI may review and suggest reclassification when available.
