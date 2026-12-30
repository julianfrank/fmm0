// src/components/home/BalanceStrip.tsx
// Bottom strip: Month + Networth this month + this month's spending chip.
import type { MonthlyStatement } from "../../../core/controller";
import { fmtMoney } from "../../format";

export function BalanceStrip({ statement }: { statement: MonthlyStatement | null }) {
  if (!statement) return null;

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
