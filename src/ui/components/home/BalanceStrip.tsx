// src/components/home/BalanceStrip.tsx
// Bottom strip: Month + Networth this month + this month's spending chip.
import { fmtMoney } from "../../../core/format";
import { currentStatement } from "../../../core/networth";
import type { FinancialData } from "../../../core/types";

export function BalanceStrip({ data }: { data: FinancialData }) {
  const statement = currentStatement(data);

  return (
    <div className="balance-strip">
      <div className="balance-item">
        <span className="balance-label">Month</span>
        <span className="balance-value">
          {new Date(statement.month + "-01").toLocaleDateString(undefined, {
            month: "long",
            year: "numeric",
          })}
        </span>
      </div>
      <div className="balance-item balance-item--networth">
        <span className="balance-label">Net worth this month</span>
        <span className="balance-value">{fmtMoney(statement.networth)}</span>
      </div>
      <div className="balance-item balance-item--spend">
        <span className="balance-label">Spent this month</span>
        <span className="balance-value">{fmtMoney(statement.spentThisMonth)}</span>
      </div>
    </div>
  );
}
