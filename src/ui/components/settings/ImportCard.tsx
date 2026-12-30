// src/components/settings/ImportCard.tsx
import { useRef, useState } from "react";

export function ImportCard({ onImportData }: { onImportData: (raw: unknown) => Promise<void> }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const pick = () => fileRef.current?.click();

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const ok = window.confirm(
      `Import "${file.name}"? This will replace the data currently in this vault on this device. (Your vault stays encrypted with your password.)`,
    );
    if (!ok) return;
    setBusy(true);
    setStatus(null);
    try {
      const text = await file.text();
      const raw = JSON.parse(text);
      await onImportData(raw);
      setStatus(`Imported ${file.name}.`);
    } catch (err) {
      setStatus(`Import failed: ${err instanceof Error ? err.message : "Invalid JSON"}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card">
      <h3>Import data (JSON)</h3>
      <p className="hint">
        Load a Family Money Manager JSON export/fixture into this vault. This replaces current data
        in this vault (encrypted locally with your password).
      </p>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        onChange={onFile}
        style={{ display: "none" }}
      />
      <div className="btn-row">
        <button type="button" className="btn btn-secondary" onClick={pick} disabled={busy}>
          {busy ? "Importing..." : "Choose JSON file"}
        </button>
      </div>
      {status && <p className="form-msg info">{status}</p>}
    </section>
  );
}
