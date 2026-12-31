// src/components/settings/ImportCard.tsx
import { useRef, useState } from "react";

export function ImportCard({
  onImportData,
}: {
  onImportData: (raw: unknown, password: string) => Promise<void>;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState("");

  const pick = () => {
    if (!password) {
      setStatus("Import failed: Enter your vault password to import an FMM JSON file.");
      return;
    }
    fileRef.current?.click();
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!password) {
      setStatus("Import failed: Enter your vault password to import an FMM JSON file.");
      return;
    }
    const ok = window.confirm(
      `Import "${file.name}"? This will replace the data currently in this vault on this device. (Your vault stays encrypted with your password.)`,
    );
    if (!ok) return;
    setBusy(true);
    setStatus(null);
    try {
      const text = await file.text();
      const raw = JSON.parse(text);
      await onImportData(raw, password);
      setStatus(`Imported ${file.name}.`);
      setPassword("");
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
        Load a Family Money Manager JSON export into this vault. Password is required to decrypt and
        import the file. This replaces current data in this vault (encrypted locally with your
        password).
      </p>
      <label className="field">
        <span>Import password</span>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Vault password for this export"
          autoComplete="current-password"
          disabled={busy}
        />
      </label>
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
