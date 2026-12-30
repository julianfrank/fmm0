// src/components/home/StatementEntryCard.tsx
// Tabbed card: Import PDF Stmt | Manual Entry | History.
// Replaces the removed "Add asset", "Log expense", "Add allowance" buttons.
import { useState } from "react";
import { Icon, type IconName } from "../Icon";
import type { FinancialData } from "../../../core/types";
import { PdfImportCard } from "./PdfImportCard";
import { ManualEntry } from "./ManualEntry";
import { HistoryContent } from "./HistoryContent";
import { isAnyProviderConfigured } from "../../../core/ai";
import type { ImportRecord } from "../../types";

type EntryTab = "import" | "manual" | "history";

const TABS: Array<{ id: EntryTab; label: string; icon: IconName }> = [
  { id: "import", label: "Import PDF Stmt", icon: "up" },
  { id: "manual", label: "Manual Entry", icon: "plus" },
  { id: "history", label: "History", icon: "receipt" },
];

interface StatementEntryCardProps {
  data: FinancialData;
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
  onTab,
  onImportRecords,
  notify,
  onManualSave,
}: StatementEntryCardProps) {
  const [active, setActive] = useState<EntryTab>("import");
  const aiConfigured = isAnyProviderConfigured(data);

  return (
    <section className="card entry-card">
      <div className="entry-tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`entry-tab ${active === t.id ? "entry-tab-active" : ""}`}
            onClick={() => setActive(t.id)}
            disabled={t.id === "import" && !aiConfigured}
          >
            <Icon name={t.icon} size={16} />
            <span>{t.label}</span>
            {t.id === "import" && !aiConfigured ? (
              <span className="entry-tab-lock" title="Add an AI key in Settings to import PDFs">
                🔒
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {active === "import" && (
        <PdfImportCard
          data={data}
          onTab={onTab}
          onImportRecords={onImportRecords}
          notify={notify}
        />
      )}
      {active === "manual" && <ManualEntry data={data} onSave={onManualSave} notify={notify} />}
      {active === "history" && <HistoryContent data={data} />}
    </section>
  );
}
