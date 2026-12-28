export interface ExtractedTransaction {
  date: string; // YYYY-MM-DD
  description: string;
  amount: number; // signed: positive = deposit/credit, negative = charge/debit
  transaction_id?: string | null;
  running_balance?: number | null;
  check_number?: string | null;
  // Family member (discovered on the fly from statement holder / manual tag)
  memberId?: string | null;
  memberName?: string | null;
}

export interface ImportResult {
  success: boolean;
  transactionsAdded: number;
  transactionsSkipped: number;
  error?: string;
  errorCode?:
    | "NO_AI_KEY"
    | "BAD_PASSWORD"
    | "NO_TEXT"
    | "NO_TRANSACTIONS"
    | "INVALID_FILE"
    | "UNKNOWN";
  records: {
    type: "expense" | "asset";
    data: import("../../types").Expense | import("../../types").Asset;
  }[];
}

export type ImportStage =
  | "reading"
  | "reading_pdf"
  | "extracting_text"
  | "ai_extracting"
  | "deduping"
  | "saving"
  | "done"
  | "error";

export interface ImportProgress {
  stage: ImportStage;
  message: string;
  percent?: number;
  metrics?: {
    fileName?: string;
    fileSize?: number;
    pages?: number;
    pagesRead?: number;
    textChars?: number;
    extracted?: number;
    duplicates?: number;
    toImport?: number;
    imported?: number;
  };
}

export type ProgressCallback = (progress: ImportProgress) => void;

export type ImportPreviewItem = {
  id: string;
  kind: "new" | "duplicate";
  recordType: "expense" | "asset";
  date: string;
  description: string;
  amount: number;
  signedAmount: number;
  category?: string;
  transactionId?: string | null;
  checkNumber?: string | null;
  runningBalance?: number | null;
  sourceFile: string;
  data: import("../../types").Expense | import("../../types").Asset;
};

export interface ImportPreviewResult {
  success: boolean;
  error?: string;
  errorCode?:
    | "NO_AI_KEY"
    | "BAD_PASSWORD"
    | "NO_TEXT"
    | "NO_TRANSACTIONS"
    | "INVALID_FILE"
    | "UNKNOWN";
  items: ImportPreviewItem[];
  summary: { total: number; newCount: number; duplicateCount: number };
}
