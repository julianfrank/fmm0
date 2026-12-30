// src/utils/kanaku-brain/schema.ts
// Statement schema that the Kanaku AI uses to decipher future bank / investment / wealth statements.
// Built from the three sample statements (all password-protected with P@SSth3w0rd):
//   1. Single savings account (30 transactions, DATE/NARRATION/DEBIT/CREDIT/BALANCE)
//   2. Multi-account consolidated (Savings + Current + FD + RD, per-account sections)
//   3. 5-year wealth manager statement (equities, mutual funds, bonds, land, flat, cash)

export interface StatementSchema {
  accountHolder?: string; // name on the statement
  accountNumber?: string; // masked account number (XXXX 4821 style)
  statementPeriod?: string; // e.g. "01 Dec 2026 to 31 Dec 2026"
  currency?: string; // e.g. "INR", "USD", "GBP"
  openingBalance?: number | null;
  closingBalance?: number | null;
  totalCredits?: number | null;
  totalDebits?: number | null;
  transactions: StatementTransaction[];
}

export interface StatementTransaction {
  date: string; // YYYY-MM-DD
  description: string; // narration / payee / merchant
  debit?: number | null; // money out (positive magnitude)
  credit?: number | null; // money in (positive magnitude)
  amount?: number | null; // signed: positive = in, negative = out (normalized)
  balance?: number | null; // running balance after this row
  accountNumber?: string | null; // which account (for multi-account statements)
  category?: string; // one of the app's expense categories or "other"
  transactionId?: string | null;
  checkNumber?: string | null;
}

export const STATEMENT_FIELDS: Array<{ key: keyof StatementSchema; label: string }> = [
  { key: "accountHolder", label: "Account holder" },
  { key: "accountNumber", label: "Account number (masked)" },
  { key: "statementPeriod", label: "Statement period" },
  { key: "currency", label: "Currency" },
  { key: "openingBalance", label: "Opening balance" },
  { key: "closingBalance", label: "Closing balance" },
  { key: "totalCredits", label: "Total credits" },
  { key: "totalDebits", label: "Total debits" },
];

export const TRANSACTION_FIELDS: Array<{ key: keyof StatementTransaction; label: string }> = [
  { key: "date", label: "Date" },
  { key: "description", label: "Description / narration" },
  { key: "debit", label: "Debit (money out)" },
  { key: "credit", label: "Credit (money in)" },
  { key: "amount", label: "Signed amount" },
  { key: "balance", label: "Running balance" },
  { key: "accountNumber", label: "Account" },
  { key: "category", label: "Category" },
];
