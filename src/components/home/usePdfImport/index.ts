import { useMemo, useRef, useState } from "react";
import type { Asset, Expense, FinancialData } from "../../../types";
import { analyzePDFStatement } from "../../../utils/pdf-import";
import type { ImportPreviewItem, ImportProgress } from "../../../utils/pdf-import";

export function usePdfImport(params: {
  data: FinancialData;
  onImportRecords: (
    records: Array<{ type: "expense" | "asset"; data: Expense | Asset }>,
  ) => Promise<void>;
  notify: (msg: string) => void;
}) {
  const { data, onImportRecords, notify } = params;
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState("");
  const [importing, setImporting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [progress, setProgress] = useState<ImportProgress | null>(null);
  const [previewItems, setPreviewItems] = useState<ImportPreviewItem[]>([]);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const fileRef = useRef<HTMLInputElement>(null);

  const resetMessages = () => {
    setError(null);
    setOk(null);
  };

  const pickFile = () => {
    resetMessages();
    setProgress(null);
    setPreviewItems([]);
    setReviewOpen(false);
    fileRef.current?.click();
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    setFile(f);
    resetMessages();
    setProgress(null);
    setPreviewItems([]);
    setReviewOpen(false);
    console.info(
      "[PDFImport:HomeTab] file selected",
      f ? { name: f.name, size: f.size, type: f.type } : { file: null },
    );
  };

  const runAnalysis = async () => {
    resetMessages();
    setPreviewItems([]);
    setReviewOpen(false);

    if (!data.orKey?.trim()) {
      console.warn("[PDFImport:HomeTab] blocked: missing AI key");
      setError("Add an OpenRouter AI key in Settings first.");
      return;
    }
    if (!file) {
      console.warn("[PDFImport:HomeTab] blocked: no file selected");
      setError("Choose a PDF statement file first.");
      return;
    }

    console.info("[PDFImport:HomeTab] analyze clicked", {
      fileName: file.name,
      fileType: file.type,
      fileSize: file.size,
      hasPassword: !!password,
      passwordLength: password.length,
    });

    setImporting(true);
    setProgress({ stage: "reading", message: "Starting import…", percent: 2 });
    try {
      const result = await analyzePDFStatement({
        file,
        password,
        orKey: data.orKey,
        orModel: data.orModel ?? null,
        existingData: data,
        onProgress: (p) => {
          console.debug("[PDFImport:HomeTab] progress", p);
          setProgress(p);
        },
      });
      console.info("[PDFImport:HomeTab] analysis result", result);

      if (!result.success) {
        setError(result.error || "Could not read this statement.");
        setProgress((prev) => ({
          stage: "error",
          message: result.error || "Could not read this statement.",
          percent: 100,
          metrics: prev?.metrics,
        }));
        return;
      }

      const initialSelection: Record<string, boolean> = {};
      for (const item of result.items) initialSelection[item.id] = item.kind === "new";
      setPreviewItems(result.items);
      setSelectedIds(initialSelection);
      setReviewOpen(true);
      setProgress({
        stage: "done",
        message: `Found ${result.summary.newCount} new and ${result.summary.duplicateCount} already-saved entries. Review them before saving.`,
        percent: 100,
        metrics: {
          extracted: result.summary.total,
          duplicates: result.summary.duplicateCount,
          toImport: result.summary.newCount,
        },
      });
    } catch (err) {
      console.error("[PDFImport:HomeTab] analysis threw", err);
      const msg = err instanceof Error ? err.message : "Unexpected import error.";
      setError(msg);
      setProgress((prev) => ({
        stage: "error",
        message: msg,
        percent: 100,
        metrics: prev?.metrics,
      }));
    } finally {
      setImporting(false);
    }
  };

  const toggleSelect = (id: string) => {
    const item = previewItems.find((i) => i.id === id);
    if (!item || item.kind === "duplicate") return; // duplicates locked (option A)
    setSelectedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const selectedItems = useMemo(
    () => previewItems.filter((i) => i.kind === "new" && selectedIds[i.id]),
    [previewItems, selectedIds],
  );

  const confirmSave = async () => {
    if (selectedItems.length === 0) {
      setError("No new entries selected to save.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const records = selectedItems.map((i) => ({ type: i.recordType, data: i.data }));
      console.info("[PDFImport:HomeTab] saving selected records", { count: records.length });
      setProgress({
        stage: "saving",
        message: `Saving ${records.length} selected entr${records.length === 1 ? "y" : "ies"}…`,
        percent: 98,
        metrics: {
          extracted: previewItems.length,
          duplicates: previewItems.filter((i) => i.kind === "duplicate").length,
          toImport: records.length,
          imported: records.length,
        },
      });
      await onImportRecords(records);
      const msg = `Saved ${records.length} new entr${records.length === 1 ? "y" : "ies"}. ${previewItems.filter((i) => i.kind === "duplicate").length} duplicate${previewItems.filter((i) => i.kind === "duplicate").length === 1 ? "" : "s"} were left out.`;
      setOk(msg);
      notify(msg);
      setReviewOpen(false);
      setPreviewItems([]);
      setSelectedIds({});
      setFile(null);
      setPassword("");
      setProgress({
        stage: "done",
        message: msg,
        percent: 100,
        metrics: {
          extracted: previewItems.length,
          duplicates: previewItems.filter((i) => i.kind === "duplicate").length,
          imported: records.length,
        },
      });
      if (fileRef.current) fileRef.current.value = "";
    } catch (err) {
      console.error("[PDFImport:HomeTab] save threw", err);
      setError(err instanceof Error ? err.message : "Could not save the selected entries.");
    } finally {
      setSaving(false);
    }
  };

  const closeReview = () => {
    if (saving) return;
    setReviewOpen(false);
    console.info("[PDFImport:HomeTab] review closed without saving");
  };

  return {
    file,
    password,
    setPassword,
    importing,
    saving,
    error,
    ok,
    progress,
    previewItems,
    reviewOpen,
    selectedIds,
    selectedCount: selectedItems.length,
    duplicateCount: previewItems.filter((i) => i.kind === "duplicate").length,
    newCount: previewItems.filter((i) => i.kind === "new").length,
    fileRef,
    pickFile,
    onFileChange,
    runAnalysis,
    toggleSelect,
    confirmSave,
    closeReview,
  };
}
