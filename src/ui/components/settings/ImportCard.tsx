// src/components/settings/ImportCard.tsx
import { useEffect, useRef, useState } from "react";
import {
  clearHandle,
  loadHandle,
  pickJsonOpenFile,
  readFileFromHandle,
  saveHandle,
  supportsOpenFilePicker,
  verifyHandlePermission,
  type JsonFileHandle,
} from "../../fileSystemAccess";

type PendingImport = { name: string; text: string; handle: JsonFileHandle | null };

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
  const [pending, setPending] = useState<PendingImport | null>(null);
  const [fileHandle, setFileHandle] = useState<JsonFileHandle | null>(null);
  const [linkedName, setLinkedName] = useState<string | null>(null);
  const [storedName, setStoredName] = useState<string | null>(null);
  const canFsOpen = supportsOpenFilePicker();

  useEffect(() => {
    if (!canFsOpen) return;
    let cancelled = false;
    void (async () => {
      const handle = await loadHandle("import-json");
      if (cancelled || !handle) return;
      setStoredName(handle.name || "previous backup file");
    })();
    return () => {
      cancelled = true;
    };
  }, [canFsOpen]);

  const ensurePassword = (): boolean => {
    if (password) return true;
    setStatus(`Enter the ${passwordLabel.toLowerCase()} for this backup.`);
    return false;
  };

  const loadPending = (next: PendingImport) => {
    setPending(next);
    setStatus(null);
    setPassword("");
  };

  const pickLegacy = () => {
    setStatus(null);
    fileRef.current?.click();
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setStatus(null);
    try {
      const text = await file.text();
      loadPending({ name: file.name, text, handle: null });
    } catch (err) {
      setStatus(`Could not read file: ${err instanceof Error ? err.message : "Unknown error"}`);
    } finally {
      setBusy(false);
    }
  };

  const pickFs = async () => {
    setBusy(true);
    setStatus(null);
    try {
      const handle = await pickJsonOpenFile();
      if (!handle) return;
      const ok = await verifyHandlePermission(handle, "read");
      if (!ok) {
        setStatus("Permission to read the file was not granted.");
        return;
      }
      const file = await readFileFromHandle(handle);
      const text = await file.text();
      setFileHandle(handle);
      setLinkedName(handle.name);
      setStoredName(handle.name);
      await saveHandle("import-json", handle);
      loadPending({ name: handle.name, text, handle });
    } catch (err) {
      setStatus(`Could not open file: ${err instanceof Error ? err.message : "Unknown error"}`);
    } finally {
      setBusy(false);
    }
  };

  const reloadLinked = async () => {
    const handle = fileHandle ?? (await loadHandle("import-json"));
    if (!handle) {
      setStoredName(null);
      setStatus("No previously linked import file was found.");
      return;
    }
    setBusy(true);
    setStatus(null);
    try {
      const ok = await verifyHandlePermission(handle, "read");
      if (!ok) {
        setStatus("Permission to read the file was not granted.");
        return;
      }
      const file = await readFileFromHandle(handle);
      const text = await file.text();
      setFileHandle(handle);
      setLinkedName(handle.name);
      setStoredName(handle.name);
      await saveHandle("import-json", handle);
      loadPending({ name: handle.name, text, handle });
    } catch (err) {
      setStatus(`Could not read file: ${err instanceof Error ? err.message : "Unknown error"}`);
    } finally {
      setBusy(false);
    }
  };

  const runImport = async () => {
    if (!pending) {
      setStatus("Choose a backup file first.");
      return;
    }
    if (!ensurePassword()) return;

    let raw: unknown;
    try {
      raw = JSON.parse(pending.text);
    } catch {
      setStatus("Import failed: Invalid JSON");
      return;
    }

    const ok = window.confirm(
      confirmMessage?.(pending.name) ??
        `Import "${pending.name}"? This will replace the data currently in this vault on this device. (Your vault stays encrypted with your password.)`,
    );
    if (!ok) return;

    setBusy(true);
    setStatus(null);
    try {
      await onImportData(raw, password);
      setStatus(`Imported ${pending.name}.`);
      setPassword("");
      setPending(null);
    } catch (err) {
      setStatus(
        `Import failed: ${err instanceof Error ? err.message : "Invalid file or password"}`,
      );
    } finally {
      setBusy(false);
    }
  };

  const forgetLinked = async () => {
    await clearHandle("import-json");
    setFileHandle(null);
    setLinkedName(null);
    setStoredName(null);
    setStatus("Forgot the linked import file.");
  };

  const linked = linkedName ?? storedName;

  return (
    <section className="card">
      <h3>{title}</h3>
      <p className="hint">{description}</p>

      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        onChange={onFile}
        style={{ display: "none" }}
      />

      <div className="btn-row" style={{ alignItems: "center" }}>
        {canFsOpen ? (
          <button type="button" className="btn btn-primary" onClick={pickFs} disabled={busy}>
            {pending ? "Choose different file" : buttonLabel}
          </button>
        ) : (
          <button type="button" className="btn btn-secondary" onClick={pickLegacy} disabled={busy}>
            {pending ? "Choose different file" : buttonLabel}
          </button>
        )}
        {canFsOpen ? (
          <button type="button" className="btn btn-ghost" onClick={pickLegacy} disabled={busy}>
            Use basic file chooser
          </button>
        ) : null}
        {pending ? (
          <span className="hint" style={{ margin: 0 }}>
            Selected: <strong style={{ color: "var(--ink)" }}>{pending.name}</strong>
          </span>
        ) : null}
      </div>

      {canFsOpen && linked ? (
        <div className="btn-row" style={{ marginTop: "0.5rem", alignItems: "center" }}>
          <span className="hint" style={{ margin: 0 }}>
            Linked file: <strong style={{ color: "var(--ink)" }}>{linked}</strong>
          </span>
          <button type="button" className="btn btn-ghost" onClick={reloadLinked} disabled={busy}>
            Reload
          </button>
          <button type="button" className="btn btn-ghost" onClick={forgetLinked} disabled={busy}>
            Forget
          </button>
        </div>
      ) : null}

      {pending ? (
        <>
          <label className="field" style={{ marginTop: "0.75rem" }}>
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
          <div className="btn-row">
            <button type="button" className="btn btn-primary" onClick={runImport} disabled={busy}>
              {busy ? busyLabel : "Import backup"}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setPending(null);
                setPassword("");
                setStatus(null);
              }}
              disabled={busy}
            >
              Cancel
            </button>
          </div>
        </>
      ) : null}

      {status && <p className="form-msg info">{status}</p>}
    </section>
  );
}
