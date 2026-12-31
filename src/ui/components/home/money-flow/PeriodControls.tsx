// src/ui/components/home/money-flow/PeriodControls.tsx
import { clampN, type FlowPeriodKind } from "../../../../core/controller";
import { PERIODS } from "./types";

export function PeriodControls({
  periodKind,
  n,
  onPeriodKind,
  onN,
}: {
  periodKind: FlowPeriodKind;
  n: number;
  onPeriodKind: (kind: FlowPeriodKind) => void;
  onN: (n: number) => void;
}) {
  return (
    <div className="money-flow-controls">
      <label className="budget-month-label" htmlFor="flow-period">
        Period
        <select
          id="flow-period"
          className="budget-month-input"
          value={periodKind}
          onChange={(e) => onPeriodKind(e.target.value as FlowPeriodKind)}
        >
          {PERIODS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
      </label>
      {periodKind === "last-n-months" ? (
        <label className="budget-month-label money-flow-slider" htmlFor="flow-n">
          Months: {clampN(n)}
          <input
            id="flow-n"
            type="range"
            min={2}
            max={13}
            value={clampN(n)}
            onChange={(e) => onN(Number(e.target.value))}
          />
        </label>
      ) : null}
    </div>
  );
}
