import { useEffect } from "react";
import type { ImportPreviewItem } from "../../../core/pdf-import";
import { fmtMoney, dateLabel } from "../../../core/format";

function kindLabel(item: ImportPreviewItem): string {
  if (item.recordType === "expense") return "Money out";
  return "Money in";
}

function categoryLabel(cat?: string): string {
  if (!cat) return "Other";
  return cat.charAt(0).toUpperCase() + cat.slice(1);
}

export function PdfReviewModal({
  open,
  items,
  selectedIds,
  newCount,
  duplicateCount,
  saving,
  onToggle,
  onClose,
  onConfirm,
}: {
  open: boolean;
  items: ImportPreviewItem[];
  selectedIds: Record<string, boolean>;
  newCount: number;
  duplicateCount: number;
  saving: boolean;
  onToggle: (id: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, saving, onClose]);

  if (!open) return null;

  const selectedCount = items.filter((i) => i.kind === "new" && selectedIds[i.id]).length;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Review imported transactions"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="modal-sheet review-sheet">
        <div className="modal-head">
          <div>
            <p className="modal-eyebrow">Review before saving</p>
            <h3 style={{ margin: 0 }}>Check these statement entries</h3>
            <p className="hint" style={{ marginTop: "0.25rem" }}>
              We found {items.length} entr{items.length === 1 ? "y" : "ies"}. {newCount} new,{" "}
              {duplicateCount} already saved. Duplicates are highlighted and won’t be saved again.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            disabled={saving}
            aria-label="Close review"
          >
            Close
          </button>
        </div>

        <div className="review-summary">
          <div className="import-metric">
            <span className="import-metric-label">Found</span>
            <span className="import-metric-value">{items.length}</span>
          </div>
          <div className="import-metric">
            <span className="import-metric-label">New</span>
            <span className="import-metric-value">{newCount}</span>
          </div>
          <div className="import-metric">
            <span className="import-metric-label">Already saved</span>
            <span className="import-metric-value">{duplicateCount}</span>
          </div>
        </div>

        <div className="review-list">
          {items.map((item) => {
            const isDuplicate = item.kind === "duplicate";
            const checked = !!selectedIds[item.id];
            return (
              <label
                key={item.id}
                className={`review-item ${isDuplicate ? "is-duplicate" : "is-new"} ${checked ? "is-selected" : ""}`}
              >
                <div className="review-item-top">
                  <div className="review-item-check">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={isDuplicate || saving}
                      onChange={() => onToggle(item.id)}
                      aria-label={`Select ${item.description}`}
                    />
                  </div>
                  <div className="review-item-main">
                    <div className="review-item-title-row">
                      <span className="review-item-title">{item.description}</span>
                      <span
                        className={`review-badge ${isDuplicate ? "badge-duplicate" : "badge-new"}`}
                      >
                        {isDuplicate ? "Already saved" : "New"}
                      </span>
                    </div>
                    <p className="review-item-plain">
                      {kindLabel(item)} • {dateLabel(item.date)} • {categoryLabel(item.category)}
                    </p>
                    <div className="review-item-meta">
                      {item.transactionId ? (
                        <span className="review-chip">ID: {item.transactionId}</span>
                      ) : null}
                      {item.checkNumber ? (
                        <span className="review-chip">Check no: {item.checkNumber}</span>
                      ) : null}
                      {item.runningBalance != null ? (
                        <span className="review-chip">
                          Balance after: {fmtMoney(item.runningBalance)}
                        </span>
                      ) : null}
                      <span className="review-chip">From: {item.sourceFile}</span>
                    </div>
                  </div>
                  <div className="review-item-amount">
                    <span className={item.signedAmount < 0 ? "amount-out" : "amount-in"}>
                      {item.signedAmount < 0 ? "-" : "+"}
                      {fmtMoney(item.amount)}
                    </span>
                    <span className="review-item-amount-label">
                      {item.signedAmount < 0 ? "money out" : "money in"}
                    </span>
                  </div>
                </div>
              </label>
            );
          })}
        </div>

        <div className="review-actions">
          <p className="hint" style={{ margin: 0 }}>
            {selectedCount} new entr{selectedCount === 1 ? "y" : "ies"} will be saved.
          </p>
          <div className="btn-row" style={{ margin: 0 }}>
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={onConfirm}
              disabled={saving || selectedCount === 0}
            >
              {saving
                ? "Saving…"
                : `Save ${selectedCount} entr${selectedCount === 1 ? "y" : "ies"}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
