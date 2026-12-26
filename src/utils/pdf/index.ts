import type { FinancialData } from "../../types";
import type { ImportPreviewResult, ImportPreviewItem, ProgressCallback } from "./types";
import { extractPdfText } from "./extract-text";
import { extractTransactionsWithAI } from "./ai-extract";
import {
  buildExistingKeys,
  classifyAndBuildRecord,
  makeDedupeKey,
  makeLooseDedupeKey,
} from "./dedupe";

export type {
  ImportResult,
  ImportPreviewResult,
  ImportPreviewItem,
  ExtractedTransaction,
  ImportProgress,
  ImportStage,
  ProgressCallback,
} from "./types";

const LOG_PREFIX = "[PDFImport:index]";

export async function analyzePDFStatement(params: {
  file: File;
  password: string;
  orKey: string | null | undefined;
  orModel: string | null;
  existingData: FinancialData;
  onProgress?: ProgressCallback;
}): Promise<ImportPreviewResult> {
  const { file, password, orKey, orModel, existingData, onProgress } = params;
  // console.info(LOG_PREFIX, 'analyzePDFStatement called', {
  //   fileName: file?.name,
  //   fileType: file?.type,
  //   fileSize: file?.size,
  //   hasPassword: !!password,
  //   passwordLength: password?.length ?? 0,
  //   hasOrKey: !!orKey?.trim(),
  //   existingAssets: existingData?.assets?.length ?? 0,
  //   existingExpenses: existingData?.expenses?.length ?? 0,
  // })

  if (!orKey || !orKey.trim()) {
    console.warn(LOG_PREFIX, "missing OpenRouter key");
    return {
      success: false,
      error: "Add an OpenRouter AI key in Settings to import PDF statements.",
      errorCode: "NO_AI_KEY",
      items: [],
      summary: { total: 0, newCount: 0, duplicateCount: 0 },
    };
  }

  if (!file) {
    console.warn(LOG_PREFIX, "missing file");
    return {
      success: false,
      error: "Choose a PDF file first.",
      errorCode: "INVALID_FILE",
      items: [],
      summary: { total: 0, newCount: 0, duplicateCount: 0 },
    };
  }

  const name = file.name.toLowerCase();
  if (file.type !== "application/pdf" && !name.endsWith(".pdf")) {
    console.warn(LOG_PREFIX, "invalid file type", { fileType: file.type, name: file.name });
    return {
      success: false,
      error: "Please select a PDF file.",
      errorCode: "INVALID_FILE",
      items: [],
      summary: { total: 0, newCount: 0, duplicateCount: 0 },
    };
  }

  console.info(LOG_PREFIX, "step 1: extract PDF text", {
    fileName: file.name,
    fileType: file.type,
    fileSize: file.size,
    hasPassword: !!password,
    passwordLength: password?.length ?? 0,
    hasOrKey: !!orKey?.trim(),
    existingAssets: existingData?.assets?.length ?? 0,
    existingExpenses: existingData?.expenses?.length ?? 0,
  });
  const extracted = await extractPdfText(file, password, onProgress);
  if (!extracted.ok) {
    console.warn(LOG_PREFIX, "PDF text extraction failed", {
      fileName: file.name,
      fileType: file.type,
      fileSize: file.size,
      error: extracted.error,
      errorCode: extracted.code,
    });
    onProgress?.({ stage: "error", message: extracted.error, percent: 100 });
    return {
      success: false,
      error: extracted.error,
      errorCode: extracted.code,
      items: [],
      summary: { total: 0, newCount: 0, duplicateCount: 0 },
    };
  }

  console.info(LOG_PREFIX, "step 2: AI transaction extraction", {
    orModel,
    textLength: extracted.text.length,
  });
  let transactions;
  try {
    transactions = await extractTransactionsWithAI(
      extracted.text,
      orKey.trim(),
      file.name,
      onProgress,
      orModel ?? undefined,
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "AI extraction failed.";
    const isAuth = /401|403|unauthorized|invalid|key/i.test(msg);
    console.error(LOG_PREFIX, "AI extraction failed", {
      msg,
      isAuth,
      model: orModel,
      errName: err instanceof Error ? err.name : undefined,
      errStack: err instanceof Error ? err.stack?.split("\n").slice(0, 3).join(" | ") : undefined,
    });
    const error = isAuth
      ? "AI request failed. Check your OpenRouter key in Settings and try again."
      : `Could not extract transactions: ${msg}`;
    onProgress?.({ stage: "error", message: error, percent: 100 });
    return {
      success: false,
      error,
      errorCode: isAuth ? "NO_AI_KEY" : "UNKNOWN",
      items: [],
      summary: { total: 0, newCount: 0, duplicateCount: 0 },
    };
  }

  if (!transactions || transactions.length === 0) {
    console.warn(LOG_PREFIX, "no transactions extracted");
    const error =
      "No transactions were found in this PDF. Try a different statement or check the file.";
    onProgress?.({ stage: "error", message: error, percent: 100 });
    return {
      success: false,
      error,
      errorCode: "NO_TRANSACTIONS",
      items: [],
      summary: { total: 0, newCount: 0, duplicateCount: 0 },
    };
  }
  console.info(LOG_PREFIX, "step 2 done", { transactionCount: transactions.length });

  onProgress?.({
    stage: "deduping",
    message: `Checking ${transactions.length} extracted transaction${transactions.length === 1 ? "" : "s"} for duplicates…`,
    percent: 88,
    metrics: { extracted: transactions.length },
  });

  console.info(LOG_PREFIX, "step 3: dedupe + classify (preview)");
  const existingKeys = buildExistingKeys(existingData);
  const seen = new Set<string>();
  const items: ImportPreviewItem[] = [];

  for (const tx of transactions) {
    const loose = makeLooseDedupeKey({
      date: tx.date,
      description: tx.description,
      amount: Math.abs(tx.amount),
    });
    const strict = makeDedupeKey({
      date: tx.date,
      description: tx.description,
      amount: Math.abs(tx.amount),
      transactionId: tx.transaction_id,
      checkNumber: tx.check_number,
    });

    if (!tx.date || !tx.description || !Number.isFinite(tx.amount) || tx.amount === 0) {
      console.debug(LOG_PREFIX, "skip invalid tx", { tx });
      continue;
    }

    const isDuplicate =
      existingKeys.has(loose) || existingKeys.has(strict) || seen.has(loose) || seen.has(strict);
    const classified = classifyAndBuildRecord(tx, file.name);

    items.push({
      id: classified.data.id,
      kind: isDuplicate ? "duplicate" : "new",
      recordType: classified.type,
      date: tx.date,
      description: tx.description,
      amount: Math.abs(tx.amount),
      signedAmount: tx.amount,
      category: (tx as any).category,
      transactionId: tx.transaction_id ?? null,
      checkNumber: tx.check_number ?? null,
      runningBalance: tx.running_balance ?? null,
      sourceFile: file.name,
      data: classified.data,
    });

    // Mark seen so duplicates inside the same file are also flagged
    seen.add(loose);
    seen.add(strict);
  }

  const duplicateCount = items.filter((i) => i.kind === "duplicate").length;
  const newCount = items.filter((i) => i.kind === "new").length;
  const result: ImportPreviewResult = {
    success: true,
    items,
    summary: { total: items.length, newCount, duplicateCount },
  };
  console.info(LOG_PREFIX, "analysis complete", result.summary);
  onProgress?.({
    stage: "deduping",
    message: `Found ${newCount} new and ${duplicateCount} already-saved transaction${items.length === 1 ? "" : "s"}. Review before saving.`,
    percent: 100,
    metrics: { extracted: items.length, duplicates: duplicateCount, toImport: newCount },
  });
  return result;
}
