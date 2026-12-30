// src/components/settings/ExportCard.tsx
// Export data + JSON schema download buttons for the alternate UI builder.
import { useState } from "react";
import type { FinancialData } from "../../../core/types";
import { storage } from "../../../core/storage";
import { exportFileName } from "../../../core/exportFileName";

export function ExportCard({ data }: { data: FinancialData }) {
  const [status, setStatus] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleExport = async () => {
    if (!data) return;
    setIsSaving(true);
    try {
      if (!storage.isUnlocked) {
        setStatus("Export failed: vault is locked.");
        return;
      }
      // Preserve structure; encrypt only leaf values (property names stay plaintext).
      const payload = await storage.buildExportPayload(data);
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const fname = exportFileName(data.profile?.name ?? null);
      a.download = fname;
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
    // Standalone JSON Schema for FinancialData, documented for alternate UI builder.
    const schema = {
      $schema: "http://json-schema.org/draft-07/schema#",
      title: "Family Money Manager Financial Data",
      version: "1.0",
      type: "object",
      required: ["assets", "expenses", "networthHistory"],
      properties: {
        version: {
          type: "string",
          title: "Schema Version",
          const: "1.0",
        },
        assets: {
          type: "array",
          title: "Assets",
          items: {
            type: "object",
            required: ["id", "name", "type", "value", "createdAt"],
            properties: {
              id: { type: "string" },
              name: { type: "string" },
              type: {
                type: "string",
                enum: [
                  "cash",
                  "savings",
                  "investments",
                  "gold",
                  "vehicle",
                  "land",
                  "building",
                  "other",
                ],
              },
              value: { type: "number" },
              note: { type: ["string", "null"] },
              createdAt: { type: "string", format: "date-time" },
              transactionId: { type: ["string", "null"] },
              runningBalance: { type: ["number", "null"] },
              checkNumber: { type: ["string", "null"] },
              sourceFile: { type: ["string", "null"] },
              memberId: { type: ["string", "null"] },
              memberName: { type: ["string", "null"] },
            },
          },
        },
        expenses: {
          type: "array",
          title: "Expenses",
          items: {
            type: "object",
            required: ["id", "category", "amount", "date", "createdAt"],
            properties: {
              id: { type: "string" },
              category: {
                type: "string",
                enum: [
                  "food",
                  "transport",
                  "education",
                  "entertainment",
                  "clothes",
                  "subscriptions",
                  "health",
                  "housing",
                  "utilities",
                  "other",
                ],
              },
              amount: { type: "number" },
              description: { type: "string" },
              date: { type: "string", format: "date" },
              createdAt: { type: "string", format: "date-time" },
              transactionId: { type: ["string", "null"] },
              runningBalance: { type: ["number", "null"] },
              checkNumber: { type: ["string", "null"] },
              sourceFile: { type: ["string", "null"] },
              memberId: { type: ["string", "null"] },
              memberName: { type: ["string", "null"] },
            },
          },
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
          properties: {
            name: { type: "string" },
          },
        },
        orKey: { type: ["string", "null"] },
        orModel: { type: ["string", "null"] },
        primaryProvider: {
          type: ["string", "null"],
          enum: ["openrouter", "browser-ai", null],
        },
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
        Download a JSON file with all of your data and configuration, or a JSON Schema file that
        another code AI can use to build a reader or alternate UI.
      </p>
      <div className="btn-row">
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleExport}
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
      {status && <p className="form-msg info">{status}</p>}
    </section>
  );
}
