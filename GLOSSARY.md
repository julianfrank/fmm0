# Glossary — Kanaku Brain (Family Money Manager)

Bounded context: statement import & AI-driven transaction extraction.

## Terms

**Kanaku Brain**  
The knowledge base the Kanaku AI uses to decipher future bank / investment / wealth statements. Contains field synonyms, normalization rules, classification keywords, and few-shot example rows derived from synthetic sample statements.

**Statement Schema**  
Canonical shape of a parsed statement: account holder, masked account number, statement period, currency, opening/closing balances, total credits/debits, and a list of transactions.

**Statement Transaction**  
A single normalized row extracted from a statement: date, description, debit/credit/signed amount, running balance, account number, category, transaction ID, check number.

**Field Synonyms**  
Mapping from canonical field names (date, description, debit, credit, etc.) to the column headers seen across different statement types (e.g. `NARRATION` ≈ `TRANSACTION DESCRIPTION` ≈ `DESCRIPTION`).

**Classification Keywords**  
Keyword lists used to classify a transaction row as income/money-in, expense/money-out, or asset/investment (e.g. `SALARY` → income, `EMI` → expense, `SIP` → asset).

**Normalization Rules**  
Rules for converting raw statement text into canonical form: stripping Indian comma format from amounts, converting date formats (DD-MM-YYYY → YYYY-MM-DD), handling masked account numbers, assigning debit/credit signs.

**Few-Shot Examples**  
Real rows from the three sample statements (single savings account, multi-account consolidated, 5-year wealth manager) mapped to their normalized output. Used to train the AI on actual patterns.

**Extract / PdfExtract**  
A persisted record of a parsed PDF statement: filename, extraction timestamp, and the list of extracted transactions. Used by the AI as proof/citation for later analysis.

**Multi-Account Statement**  
A single PDF containing multiple account sections (e.g. Savings + Current + FD + RD), each with its own transaction table.

**Wealth Statement**  
A statement covering investments, real estate, bonds, and cash over multiple years (e.g. 2022–2026), including stock trade registers and monthly asset valuations.
