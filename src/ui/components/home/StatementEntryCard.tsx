// src/components/home/StatementEntryCard.tsx
// Tabbed card: Import PDF Stmt | Manual Entry | History.
// Replaces the removed "Add asset", "Log expense", "Add allowance" buttons.
import { useEffect, useState } from "react";
import { Icon, type IconName } from "../Icon";
import type { FinancialData } from "../../../core/types";
import type { AppController, ImportRecord, MonthlyStatement } from "../../../core/controller";
import { PdfImportCard } from "./PdfImportCard";
import { ManualEntry } from "./ManualEntry";
import { HistoryContent } from "./HistoryContent";

type EntryTab = "import" | "manual" | "history";

const TABS: Array<{ id: EntryTab; label: string; icon: IconName }> = [
  { id: "import", label: "Import PDF Stmt", icon: "up" },
  { id: "manual", label: "Manual Entry", icon: "plus" },
  { id: "history", label: "History", icon: "receipt" },
];

interface StatementEntryCardProps {
  data: FinancialData;
  statement: MonthlyStatement | null;
  aiConfigured: boolean;
  coach: AppController["coach"];
  importExport: AppController["importExport"];
  onTab: (tab: string) => void;
  onImportRecords: (records: ImportRecord[]) => Promise<void>;
  notify: (msg: string) => void;
  onManualSave: (entry: {
    type: "income" | "expense" | "asset";
    amount: number;
    category: string;
    description: string;
    date: string;
    note?: string;
    account?: string;
    memberName?: string;
  }) => void;
}

export function StatementEntryCard({
  data,
  statement,
  aiConfigured,
  coach,
  importExport,
  onTab,
  onImportRecords,
  notify,
  onManualSave,
}: StatementEntryCardProps) {
  const [active, setActive] = useState<EntryTab>(aiConfigured ? "import" : "history");

  useEffect(() => {
    if (!aiConfigured && (active === "import" || active === "manual")) {
      setActive("history");
    }
  }, [aiConfigured, active]);

  return (
    <section className="card entry-card">
      <div className="entry-tabs">
        {TABS.map((t) => {
          const locked = (t.id === "import" || t.id === "manual") && !aiConfigured;
          return (
            <button
              key={t.id}
              type="button"
              className={`entry-tab ${active === t.id ? "entry-tab-active" : ""}`}
              onClick={() => setActive(t.id)}
              disabled={locked}
              aria-disabled={locked}
              title={locked ? "AI is unverified, so this feature is disabled." : undefined}
            >
              <Icon name={t.icon} size={16} />
              <span>{t.label}</span>
              {locked ? (
                <span className="entry-tab-lock" aria-hidden="true">
                  🔒
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {active === "import" && (
        <PdfImportCard
          aiConfigured={aiConfigured}
          importExport={importExport}
          onTab={onTab}
          onImportRecords={onImportRecords}
          notify={notify}
        />
      )}
      {active === "manual" &&
        (aiConfigured ? (
          <ManualEntry
            data={data}
            aiConfigured={aiConfigured}
            coach={coach}
            onSave={onManualSave}
            notify={notify}
          />
        ) : (
          <section className="card">
            <h3>Manual entry is disabled</h3>
            <p className="hint">
              AI is unverified, so this feature is disabled. Manual-entry AI treatment will be
              introduced soon. Test an AI provider in Settings to enable it.
            </p>
            <div className="field">
              <button className="btn btn-primary" onClick={() => onTab("settings")}>
                <Icon name="settings" size={16} /> Go to Settings
              </button>
            </div>
          </section>
        ))}
      {active === "history" && <HistoryContent data={data} statement={statement} />}
    </section>
  );
}
