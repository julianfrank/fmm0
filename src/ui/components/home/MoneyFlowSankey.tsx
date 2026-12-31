// src/ui/components/home/MoneyFlowSankey.tsx
// Money-flow Sankey for a selected period. Pure SVG, no external deps.
import { useMemo, useState } from "react";
import type { FinancialData } from "../../../core/types";
import { computeMoneyFlow, clampN, type FlowPeriodKind } from "../../../core/controller";
import { PeriodControls } from "./money-flow/PeriodControls";
import { SankeySvg } from "./money-flow/SankeySvg";

export function MoneyFlowSankey({ data }: { data: FinancialData }) {
  const [periodKind, setPeriodKind] = useState<FlowPeriodKind>("this-month");
  const [n, setN] = useState(3);

  const flow = useMemo(
    () => computeMoneyFlow(data, { kind: periodKind, n: clampN(n) }),
    [data, periodKind, n],
  );
  const hasData =
    flow.available !== 0 ||
    flow.expensesTotal > 0 ||
    flow.goals.length > 0 ||
    flow.moneyIn > 0 ||
    flow.carryForward !== 0;

  return (
    <section className="card money-flow-card">
      <div className="money-flow-head">
        <div>
          <p className="statement-label">Money flow</p>
          <h3 className="money-flow-title">Where your money went</h3>
          <p className="hint money-flow-sub">
            Carry forward + money in, split across expenses, budgets, and goals.
          </p>
        </div>
        <PeriodControls periodKind={periodKind} n={n} onPeriodKind={setPeriodKind} onN={setN} />
      </div>

      {!hasData ? (
        <div className="empty" style={{ height: 220 }}>
          No money flow yet for this period. Add income, expenses, or goals to see it.
        </div>
      ) : (
        <SankeySvg flow={flow} />
      )}

      <div className="money-flow-legend">
        <span>
          <i className="flow-dot" style={{ background: "#7dcf9a" }} />
          Budget/goal fill = achieved
        </span>
        <span>
          <i className="flow-dot" style={{ background: "#f28b82" }} />
          Expenses (by member)
        </span>
        <span>
          <i className="flow-dot" style={{ background: "#9ca3af" }} />
          Left over / unassigned
        </span>
      </div>
    </section>
  );
}
