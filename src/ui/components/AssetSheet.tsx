// src/components/AssetSheet.tsx
// Form for adding/editing an asset, with type option chips
import { useState } from "react";
import type { Asset, AssetType } from "../../core/types";
import { ASSET_TYPE_OPTIONS, ASSET_TYPE_META, Icon } from "./Icon";

type Props = {
  open: boolean;
  initial: Asset | null;
  onClose: () => void;
  onSave: (a: Asset) => void;
};

export function AssetSheet({ initial, onClose, onSave }: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [type, setType] = useState<AssetType>(initial?.type ?? "cash");
  const [value, setValue] = useState(initial ? String(initial.value) : "");
  const [note, setNote] = useState(initial?.note ?? "");

  const trimmed = name.trim();
  const parsedValue = Number(value);
  const isValid =
    trimmed.length > 0 && value.trim() !== "" && Number.isFinite(parsedValue) && parsedValue >= 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;
    const newAsset: Asset = {
      id: initial?.id || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`,
      name: trimmed,
      type,
      value: parsedValue,
      note: note.trim(),
      createdAt: new Date().toISOString(),
    };
    onSave(newAsset);
    onClose();
  };

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label="Add Asset">
      <div className="sheet-actions">
        <button className="btn-secondary" onClick={onClose}>
          Close
        </button>
      </div>
      <form onSubmit={handleSubmit} className="form">
        <div className="form-group">
          <label htmlFor="asset-name">Name</label>
          <input
            id="asset-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div className="form-group">
          <label>Type</label>
          <div className="chip-row">
            {ASSET_TYPE_OPTIONS.map((t) => (
              <button
                key={t}
                type="button"
                className={t === type ? "chip chip-active" : "chip"}
                onClick={() => setType(t)}
              >
                <Icon name={ASSET_TYPE_META[t].icon} size={14} />
                {ASSET_TYPE_META[t].label}
              </button>
            ))}
          </div>
        </div>
        <div className="form-group">
          <label htmlFor="asset-value">Value</label>
          <input
            id="asset-value"
            type="number"
            min="0"
            step="0.01"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="asset-note">Note</label>
          <input
            id="asset-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
        <button type="submit" disabled={!isValid} className="btn-primary">
          {initial ? "Update Asset" : "Add Asset"}
        </button>
      </form>
    </div>
  );
}
