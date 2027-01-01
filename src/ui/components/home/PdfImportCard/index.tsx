import { Icon } from "../../Icon";
import type { AppController, ImportProgress } from "../../../../core/controller";
import { usePdfImport } from "../usePdfImport";
import { PdfReviewModal } from "../PdfReviewModal";
import type { Expense, Asset } from "../../../../core/types";

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function stageLabel(stage: ImportProgress["stage"]): string {
  switch (stage) {
    case "reading":
      return "Reading file";
    case "reading_pdf":
      return "Opening PDF";
    case "extracting_text":
      return "Extracting text";
    case "ai_extracting":
      return "AI extraction";
    case "deduping":
      return "Checking duplicates";
    case "saving":
      return "Saving";
    case "done":
      return "Done";
    case "error":
      return "Error";
    default:
      return "Working";
  }
}

function ProgressPanel({
  progress,
  importing,
}: {
  progress: ImportProgress | null;
  importing: boolean;
}) {
  if (!progress && !importing) return null;
  const p = progress ?? { stage: "reading" as const, message: "Starting import…", percent: 2 };
  const pct = Math.max(0, Math.min(100, p.percent ?? (importing ? 10 : 100)));
  const m = p.metrics || {};

  const metrics: Array<{ label: string; value: string }> = [];
  if (m.pages != null) metrics.push({ label: "Pages", value: `${m.pagesRead ?? 0}/${m.pages}` });
  if (m.textChars != null)
    metrics.push({ label: "Text read", value: `${m.textChars.toLocaleString()} chars` });
  if (m.extracted != null) metrics.push({ label: "Found", value: String(m.extracted) });
  if (m.duplicates != null) metrics.push({ label: "Already saved", value: String(m.duplicates) });
  if (m.toImport != null) metrics.push({ label: "New", value: String(m.toImport) });
  if (m.imported != null) metrics.push({ label: "Imported", value: String(m.imported) });

  return (
    <div className="import-status" aria-live="polite">
      <div className="import-status-head">
        <div style={{ minWidth: 0 }}>
          <p className="import-status-title">{stageLabel(p.stage)}</p>
          <p className="import-status-msg">{p.message}</p>
        </div>
        <span className="import-status-percent">{pct}%</span>
      </div>
      <div
        className="import-bar"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label="PDF import progress"
      >
        <div className="import-bar-fill" style={{ width: `${pct}%` }} />
      </div>
      {metrics.length > 0 ? (
        <div className="import-metrics">
          {metrics.map((metric) => (
            <div key={metric.label} className="import-metric">
              <span className="import-metric-label">{metric.label}</span>
              <span className="import-metric-value">{metric.value}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function PdfImportCard({
  aiConfigured,
  importExport,
  onTab,
  onImportRecords,
  notify,
}: {
  aiConfigured: boolean;
  importExport: AppController["importExport"];
  onTab: (tab: string) => void;
  onImportRecords: (
    records: Array<{ type: "expense" | "asset"; data: Expense | Asset }>,
  ) => Promise<void>;
  notify: (msg: string) => void;
}) {
  const imp = usePdfImport({ aiConfigured, importExport, onImportRecords, notify });

  if (!aiConfigured) {
    return (
      <section className="card">
        <h3>PDF import is disabled</h3>
        <p className="hint">
          AI is unverified, so this feature is disabled. Test an AI provider in Settings to enable
          PDF statement import and Coach.
        </p>
        <div className="field">
          <button className="btn btn-primary" onClick={() => onTab("settings")}>
            <Icon name="settings" size={16} /> Go to Settings
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="card">
      <h3>Import PDF statement</h3>
      <p className="hint">
        Upload a bank, credit card, investment, or receipt PDF. We’ll read it, show you what we
        found in plain language, and only save entries after you confirm.
      </p>

      <input
        ref={imp.fileRef}
        type="file"
        accept="application/pdf,.pdf"
        onChange={imp.onFileChange}
        style={{ display: "none" }}
      />

      <div className="field">
        <label>PDF file</label>
        <div className="btn-row" style={{ alignItems: "center" }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={imp.pickFile}
            disabled={imp.importing || imp.saving}
          >
            <Icon name="up" size={16} /> {imp.file ? "Change file" : "Choose PDF file"}
          </button>
          {imp.file ? (
            <span className="import-file-name">
              {imp.file.name} ({formatBytes(imp.file.size)})
            </span>
          ) : null}
        </div>
      </div>

      {imp.file ? (
        <>
          <div className="field">
            <label htmlFor="pdf-password">PDF password (if protected)</label>
            <input
              id="pdf-password"
              type="password"
              value={imp.password}
              onChange={(e) => imp.setPassword(e.target.value)}
              placeholder="Enter PDF password"
              autoComplete="off"
              disabled={imp.importing || imp.saving}
            />
            <p className="hint">Leave blank if the PDF is not password-protected.</p>
          </div>

          <div className="btn-row">
            <button
              type="button"
              className="btn btn-primary"
              onClick={imp.runAnalysis}
              disabled={imp.importing || imp.saving}
            >
              {imp.importing ? "Checking statement..." : "Review statement"}
            </button>
          </div>
        </>
      ) : null}

      {imp.error ? (
        <p className="form-msg err" role="alert">
          {imp.error}{" "}
          {/key|settings|AI/i.test(imp.error) ? (
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: "0 0.25rem", textDecoration: "underline" }}
              onClick={() => onTab("settings")}
            >
              Open Settings
            </button>
          ) : null}
        </p>
      ) : null}
      {imp.ok ? (
        <p className="form-msg ok" role="status">
          {imp.ok}
        </p>
      ) : null}

      <ProgressPanel progress={imp.progress} importing={imp.importing} />

      <PdfReviewModal
        open={imp.reviewOpen}
        items={imp.previewItems}
        selectedIds={imp.selectedIds}
        newCount={imp.newCount}
        duplicateCount={imp.duplicateCount}
        saving={imp.saving}
        onToggle={imp.toggleSelect}
        onClose={imp.closeReview}
        onConfirm={imp.confirmSave}
      />
    </section>
  );
}
