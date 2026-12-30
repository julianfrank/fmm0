// src/ui/components/home/HomeTab.tsx
import type { Asset, Expense, FinancialData, MonthlyNetworth } from "../../../core/types";
import type { AppController, MonthlyStatement } from "../../../core/controller";
import { StatementEntryCard } from "./StatementEntryCard";
import { BalanceStrip } from "./BalanceStrip";
import { NetWorthChart } from "./NetWorthChart";

export function HomeTab({
  data,
  statement,
  history,
  aiConfigured,
  coach,
  importExport,
  onTab,
  onImportRecords,
  notify,
  onManualSave,
}: {
  data: FinancialData;
  statement: MonthlyStatement | null;
  history: MonthlyNetworth[];
  aiConfigured: boolean;
  coach: AppController["coach"];
  importExport: AppController["importExport"];
  onTab: (tab: string) => void;
  onImportRecords: (
    records: Array<{ type: "expense" | "asset"; data: Expense | Asset }>,
  ) => Promise<void>;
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
}) {
  return (
    <div className="page">
      <div className="section-head">
        <div>
          <h2>Your statement</h2>
          <p>One place to bring in your statements, log entries, and review your history.</p>
        </div>
      </div>

      <StatementEntryCard
        data={data}
        statement={statement}
        aiConfigured={aiConfigured}
        coach={coach}
        importExport={importExport}
        onTab={onTab}
        onImportRecords={onImportRecords}
        notify={notify}
        onManualSave={onManualSave}
      />

      <NetWorthChart statement={statement} history={history} />

      <BalanceStrip statement={statement} />
    </div>
  );
}
