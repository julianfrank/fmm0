// Export data + JSON schema download buttons for the alternate UI builder.
import { useEffect, useState } from "react";
import type { FinancialData } from "../../../core/types";
import type { AppController } from "../../../core/controller";
import { exportFileName } from "../../exportFileName";
import {
  clearHandle,
  loadHandle,
  pickJsonSaveFile,
  saveHandle,
  supportsSaveFilePicker,
  verifyHandlePermission,
  writeJsonToHandle,
  type JsonFileHandle,
} from "../../fileSystemAccess";

export function ExportCard({
  data,
  importExport,
}: {
  data: FinancialData;
  importExport: AppController["importExport"];
}) {
  const [status, setStatus] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [fileHandle, setFileHandle] = useState<JsonFileHandle | null>(null);
  const [linkedName, setLinkedName] = useState<string | null>(null);
  const [storedName, setStoredName] = useState<string | null>(null);
  const canFsSave = supportsSaveFilePicker();

  useEffect(() => {
    if (!canFsSave) return;
    let cancelled = false;
    void (async () => {
      const handle = await loadHandle("export-json");
      if (cancelled || !handle) return;
      setStoredName(handle.name || "previous export file");
    })();
    return () => {
      cancelled = true;
    };
  }, [canFsSave]);

  const buildJson = async (): Promise<string> => {
    const payload = await importExport.buildExport();
    return JSON.stringify(payload, null, 2);
  };

  const saveToHandle = async (handle: JsonFileHandle, json: string) => {
    const ok = await verifyHandlePermission(handle, "readwrite");
    if (!ok) throw new Error("Permission to write the file was not granted.");
    await writeJsonToHandle(handle, json);
    setFileHandle(handle);
    setLinkedName(handle.name);
    setStoredName(handle.name);
    await saveHandle("export-json", handle);
  };

  const handleSave = async () => {
    if (!data) return;
    if (!fileHandle) {
      await handleSaveAs();
      return;
    }
    setIsSaving(true);
    setStatus(null);
    try {
      const json = await buildJson();
      await saveToHandle(fileHandle, json);
      setStatus(`Saved to ${fileHandle.name}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setStatus(`Save failed: ${msg}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveAs = async () => {
    if (!data) return;
    setIsSaving(true);
    setStatus(null);
    try {
      const suggested = exportFileName(data.profile?.name ?? null);
      const handle = await pickJsonSaveFile(suggested);
      if (!handle) {
        setStatus(null);
        return;
      }
      const json = await buildJson();
      await saveToHandle(handle, json);
      setStatus(`Saved to ${handle.name}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setStatus(`Save failed: ${msg}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleReconnect = async () => {
    setIsSaving(true);
    setStatus(null);
    try {
      const handle = await loadHandle("export-json");
      if (!handle) {
        setStoredName(null);
        setStatus("No previously linked export file was found.");
        return;
      }
      const json = await buildJson();
      await saveToHandle(handle, json);
      setStatus(`Reconnected and saved to ${handle.name}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setStatus(`Reconnect failed: ${msg}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleForget = async () => {
    await clearHandle("export-json");
    setFileHandle(null);
    setLinkedName(null);
    setStoredName(null);
    setStatus("Forgot the linked export file.");
  };

  const handleDownload = async () => {
    if (!data) return;
    setIsSaving(true);
    setStatus(null);
    try {
      const json = await buildJson();
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = exportFileName(data.profile?.name ?? null);
      a.click();
      URL.revokeObjectURL(url);
      setStatus("Data exported successfully.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setStatus(`Export failed: ${msg}.`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSchema = () => {
    const schema = {
      $schema: "http://json-schema.org/draft-07/schema#",
      title: "Family Money Manager Financial Data",
      version: "1.1",
      type: "object",
      required: ["ledger", "networthHistory"],
      properties: {
        version: { type: "string", title: "Schema Version", const: "1.1" },
        ledger: {
          type: "object",
          title: "Double-entry Ledger (canonical)",
          required: ["accounts", "entries"],
          properties: {
            accounts: {
              type: "array",
              items: {
                type: "object",
                required: ["id", "name", "type"],
                properties: {
                  id: { type: "string" },
                  name: { type: "string" },
                  type: {
                    type: "string",
                    enum: ["asset", "liability", "equity", "income", "expense"],
                  },
                  subtype: { type: ["string", "null"] },
                  system: { type: "boolean" },
                  archived: { type: "boolean" },
                },
              },
            },
            entries: {
              type: "array",
              items: {
                type: "object",
                required: ["id", "date", "month", "memo", "source", "postings", "createdAt"],
                properties: {
                  id: { type: "string" },
                  date: { type: "string" },
                  month: { type: "string", pattern: "^\\d{4}-\\d{2}$" },
                  memo: { type: "string" },
                  source: {
                    type: "string",
                    enum: [
                      "manual",
                      "migration",
                      "reconciliation",
                      "import",
                      "ai-review",
                      "system",
                    ],
                  },
                  createdAt: { type: "string" },
                  postings: {
                    type: "array",
                    items: {
                      type: "object",
                      required: ["accountId", "amount", "side"],
                      properties: {
                        accountId: { type: "string" },
                        amount: { type: "number" },
                        side: { type: "string", enum: ["debit", "credit"] },
                        note: { type: ["string", "null"] },
                        memberId: { type: ["string", "null"] },
                        memberName: { type: ["string", "null"] },
                      },
                    },
                  },
                  meta: { type: "object" },
                },
              },
            },
          },
        },
        assets: {
          type: "array",
          title: "Assets (legacy, unused in v1.1)",
          items: { type: "object" },
        },
        expenses: {
          type: "array",
          title: "Expenses (legacy, unused in v1.1)",
          items: { type: "object" },
        },
        networthHistory: {
          type: "array",
          title: "Net Worth History",
          items: {
            type: "object",
            required: ["month", "totalAssets", "totalExpenses", "networth"],
            properties: {
              month: { type: "string", pattern: "^\\d{4}-\\d{2}$" },
              totalAssets: { type: "number" },
              totalExpenses: { type: "number" },
              networth: { type: "number" },
            },
          },
        },
        extracts: { type: "array", title: "PDF Extracts", items: { type: "object" } },
        goals: { type: "array", title: "Goals", items: { type: "object" } },
        budgetLines: { type: "array", title: "Budget Lines", items: { type: "object" } },
        members: {
          type: "array",
          title: "Family Members",
          items: {
            type: "object",
            required: ["id", "name", "aliases", "createdAt", "source"],
            properties: {
              id: { type: "string" },
              name: { type: "string" },
              aliases: { type: "array", items: { type: "string" } },
              createdAt: { type: "string" },
              source: { type: "string", enum: ["manual", "import", "discovered"] },
            },
          },
        },
        profile: {
          type: ["object", "null"],
          title: "Profile",
          properties: { name: { type: "string" } },
        },
        orKey: { type: ["string", "null"] },
        orModel: { type: ["string", "null"] },
        primaryProvider: { type: ["string", "null"], enum: ["openrouter", "browser-ai", null] },
        exportedAt: { type: "string", format: "date-time" },
      },
      additionalProperties: false,
    };
    const payload = JSON.stringify(schema, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fmm0-schema-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatus("Schema downloaded successfully.");
  };

  return (
    <section className="card">
      <h3>Data & schema</h3>
      <p className="hint">
        {canFsSave
          ? "Save your encrypted JSON backup to a file on this device. After you pick a file once, Save updates that same file directly. You can also download a JSON Schema for alternate UIs."
          : "Download a JSON file with all of your data and configuration, or a JSON Schema file that another code AI can use to build a reader or alternate UI."}
      </p>

      {canFsSave ? (
        <>
          <p className="hint" style={{ marginTop: "0.25rem" }}>
            {linkedName
              ? `Linked file: ${linkedName}. Save will update this file directly.`
              : storedName
                ? `Last file: ${storedName}. Reconnect to save to it again (your browser will ask for permission).`
                : "No file linked yet. Choose a file to enable direct saves."}
          </p>
          <div className="btn-row">
            <button
              type="button"
              className="btn btn-primary"
              onClick={fileHandle ? handleSave : storedName ? handleReconnect : handleSaveAs}
              disabled={!data || isSaving}
            >
              {isSaving
                ? "Saving..."
                : fileHandle
                  ? "Save"
                  : storedName
                    ? "Save to linked file"
                    : "Save data to file..."}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleSaveAs}
              disabled={!data || isSaving}
            >
              Save as...
            </button>
            {fileHandle || storedName ? (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={handleForget}
                disabled={isSaving}
              >
                Forget linked file
              </button>
            ) : null}
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleSchema}
              disabled={!data || isSaving}
            >
              Download JSON Schema
            </button>
          </div>
        </>
      ) : (
        <div className="btn-row">
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleDownload}
            disabled={!data || isSaving}
          >
            Download data as JSON
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleSchema}
            disabled={!data || isSaving}
          >
            Download JSON Schema
          </button>
        </div>
      )}

      {status && <p className="form-msg info">{status}</p>}
    </section>
  );
}
