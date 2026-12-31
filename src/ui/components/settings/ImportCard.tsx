// src/components/settings/ImportCard.tsx
import { useRef, useState } from "react";

export function ImportCard({
  onImportData,
  title = "Import data (JSON)",
  description = "Load a Family Money Manager JSON export into this vault. Password is required to decrypt and import the file. This replaces current data in this vault (encrypted locally with your password).",
  confirmMessage,
  buttonLabel = "Choose JSON file",
  busyLabel = "Importing...",
  passwordLabel = "Import password",
  passwordPlaceholder = "Vault password for this export",
}: {
  onImportData: (raw: unknown, password: string) => Promise<void>;
  title?: string;
  description?: string;
  confirmMessage?: (fileName: string) => string;
  buttonLabel?: string;
  busyLabel?: string;
  passwordLabel?: string;
  passwordPlaceholder?: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState("");

  const pick = () => {
    if (!password) {
      setStatus(
        `Import failed: Enter the ${passwordLabel.toLowerCase()} to import an FMM JSON file.`,
      );
      return;
    }
    fileRef.current?.click();
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!password) {
      setStatus(
        `Import failed: Enter the ${passwordLabel.toLowerCase()} to import an FMM JSON file.`,
      );
      return;
    }
    const ok = window.confirm(
      confirmMessage?.(file.name) ??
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
      <h3>{title}</h3>
      <p className="hint">{description}</p>
      <label className="field">
        <span>{passwordLabel}</span>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={passwordPlaceholder}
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
          {busy ? busyLabel : buttonLabel}
        </button>
      </div>
      {status && <p className="form-msg info">{status}</p>}
    </section>
  );
}
