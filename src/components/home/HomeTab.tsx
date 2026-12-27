import type { Asset, Expense, FinancialData } from "../../types";
import { Icon } from "../Icon";
import { StatementCard } from "./StatementCard";
import { PdfImportCard } from "./PdfImportCard";
import { RecentActivity } from "./RecentActivity";
import { MonthlyHistory } from "./MonthlyHistory";

export function HomeTab({
  data,
  statement,
  history,
  onAddAsset,
  onAddExpense,
  onAddAllowance,
  onTab,
  onImportRecords,
  notify,
}: {
  data: FinancialData;
  statement: { month: string; totalAssets: number; spentThisMonth: number; networth: number };
  history: Array<{ month: string; totalAssets: number; totalExpenses: number; networth: number }>;
  onAddAsset: () => void;
  onAddExpense: () => void;
  onAddAllowance: () => void;
  onTab: (tab: string) => void;
  onImportRecords: (
    records: Array<{ type: "expense" | "asset"; data: Expense | Asset }>,
  ) => Promise<void>;
  notify: (msg: string) => void;
}) {
  return (
    <div className="page">
      <div className="section-head">
        <div>
          <h2>Your statement</h2>
          <p>One page for the month, plus the numbers behind it.</p>
        </div>
      </div>

      <StatementCard statement={statement} history={history} />

      <div className="quick-row">
        <button className="btn btn-primary btn-expand" onClick={onAddAsset}>
          <Icon name="wallet" size={18} />
          Add asset
        </button>
        <button className="btn btn-primary btn-expand" onClick={onAddExpense}>
          <Icon name="receipt" size={18} />
          Log expense
        </button>
        <button className="btn btn-primary btn-expand" onClick={onAddAllowance}>
          <Icon name="sparkle" size={18} />
          Add allowance
        </button>
      </div>

      <PdfImportCard data={data} onTab={onTab} onImportRecords={onImportRecords} notify={notify} />

      <RecentActivity data={data} onViewAll={() => onTab("expenses")} />
      <MonthlyHistory history={history} />
    </div>
  );
}
