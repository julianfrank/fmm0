// src/components/settings/ExportCard.tsx
// Export data + JSON schema download buttons for the alternate UI builder.
import { useState } from "react";
import type { FinancialData } from "../../../core/types";
import type { AppController } from "../../../core/controller";
import { exportFileName } from "../../exportFileName";

export function ExportCard({
  data,
  importExport,
}: {
  data: FinancialData;
  importExport: AppController["importExport"];
}) {
  const [status, setStatus] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleExport = async () => {
    if (!data) return;
    setIsSaving(true);
    try {
      // Preserve structure; encrypt only leaf values (property names stay plaintext).
      const payload = await importExport.buildExport();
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
        // Legacy fields (v1.0) are no longer canonical. Canonical data is in `ledger`.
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
