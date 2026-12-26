// src/components/AssetsTab.tsx
import { useState } from "react";
import type { FinancialData, Asset } from "../types";
import { ASSET_TYPE_META, Icon } from "./Icon";

export function AssetsTab({
  data,
  onAdd,
  onEdit,
  onDelete,
}: {
  data: FinancialData;
  onAdd: () => void;
  onEdit: (asset: Asset) => void;
  onDelete: (id: string) => void;
}) {
  const [confirmId, setConfirmId] = useState<string | null>(null);

  return (
    <div className="page">
      <div className="section-head">
        <div>
          <h2>Assets</h2>
          <p>
            {data.assets.length} asset(s) — total{" "}
            {data.assets.reduce((s, a) => s + a.value, 0).toLocaleString()}
          </p>
        </div>
        <button className="btn btn-primary" onClick={onAdd}>
          Add asset
        </button>
      </div>

      {data.assets.length === 0 ? (
        <div className="empty">No assets yet. Tap “Add asset” to start tracking what you own.</div>
      ) : (
        <div className="list">
          {data.assets.map((asset) => {
            const meta = ASSET_TYPE_META[asset.type];
            const confirming = confirmId === asset.id;
            return (
              <div key={asset.id} className="list-item card-row">
                <div className="item-main">
                  <span className="item-icon">
                    <Icon name={meta.icon} size={18} />
                  </span>
                  <span className="item-title">{asset.name}</span>
                  <span className="item-meta">{meta.label}</span>
                </div>
                <div className="item-value">
                  {asset.value.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </div>
                <div className="item-actions">
                  {confirming ? (
                    <>
                      <button
                        className="icon-btn"
                        aria-label="Confirm delete"
                        onClick={() => onDelete(asset.id)}
                      >
                        <Icon name="trash" size={18} />
                      </button>
                      <button
                        className="icon-btn"
                        aria-label="Cancel"
                        onClick={() => setConfirmId(null)}
                      >
                        <Icon name="close" size={18} />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        className="icon-btn"
                        aria-label="Edit asset"
                        onClick={() => onEdit(asset)}
                      >
                        <Icon name="pencil" size={18} />
                      </button>
                      <button
                        className="icon-btn"
                        aria-label="Delete asset"
                        onClick={() => setConfirmId(asset.id)}
                      >
                        <Icon name="trash" size={18} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
