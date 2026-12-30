import type { Asset, Expense, FinancialData } from "../../../core/types";
import { StatementEntryCard } from "./StatementEntryCard";
import { BalanceStrip } from "./BalanceStrip";
import { NetWorthChart } from "./NetWorthChart";

export function HomeTab({
  data,
  onTab,
  onImportRecords,
  notify,
  onManualSave,
}: {
  data: FinancialData;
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
        onTab={onTab}
        onImportRecords={onImportRecords}
        notify={notify}
        onManualSave={onManualSave}
      />

      <NetWorthChart data={data} />

      <BalanceStrip data={data} />
    </div>
  );
}
