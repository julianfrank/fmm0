// src/components/home/NetWorthChart.tsx
// Net worth trend chart: past actuals + future pessimistic/expected/optimistic
// scenario bands. Uses the cash-flow-forecast 3-month moving average methodology.
// Pure SVG — no external dependencies, works in the single-file bundle.
import { useMemo } from "react";
import type { MonthlyNetworth } from "../../../core/types";
import type { MonthlyStatement } from "../../../core/controller";
import { fmtMoney, monthLabel } from "../../format";

interface ChartPoint {
  month: string;
  actual: number | null; // null for future months
  pessimistic: number;
  expected: number;
  optimistic: number;
}

const WIDTH = 340;
const HEIGHT = 200;
const PADDING = { top: 24, right: 24, bottom: 32, left: 44 };

export function NetWorthChart({
  statement,
  history,
}: {
  statement: MonthlyStatement | null;
  history: MonthlyNetworth[];
}) {
  if (!statement) {
    return (
      <div className="empty" style={{ height: 260 }}>
        No net worth data yet. Import a statement or add entries to see your trend.
      </div>
    );
  }
  const currentMonth = statement.month;

  const points = useMemo(() => buildChartPoints(history, currentMonth), [history, currentMonth]);

  if (points.length === 0) {
    return (
      <div className="empty" style={{ height: HEIGHT + 60 }}>
        No net worth data yet. Import a statement or add entries to see your trend.
      </div>
    );
  }

  const allValues = points.flatMap((p) => [p.pessimistic, p.expected, p.optimistic]);
  const minY = Math.min(...allValues, 0);
  const maxY = Math.max(...allValues);
  const yRange = maxY === minY ? 1 : maxY - minY;
  const yPad = yRange * 0.1;
  const yMin = minY - yPad;
  const yMax = maxY + yPad;

  const xScale = (i: number) =>
    PADDING.left + (i / (points.length - 1)) * (WIDTH - PADDING.left - PADDING.right);
  const yScale = (val: number) =>
    PADDING.top + ((yMax - val) / (yMax - yMin)) * (HEIGHT - PADDING.top - PADDING.bottom);

  // Build SVG paths
  const expectedPath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${xScale(i)} ${yScale(p.expected)}`)
    .join(" ");
  const pessimisticPath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${xScale(i)} ${yScale(p.pessimistic)}`)
    .join(" ");
  const optimisticPath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${xScale(i)} ${yScale(p.optimistic)}`)
    .join(" ");

  // Scenario band (area between pessimistic and optimistic)
  const bandPath = [
    `M ${xScale(0)} ${yScale(points[0].pessimistic)}`,
    ...points.map((p, i) => `L ${xScale(i)} ${yScale(p.pessimistic)}`),
    ...points
      .slice()
      .reverse()
      .map((p, i) => `L ${xScale(points.length - 1 - i)} ${yScale(p.optimistic)}`),
    "Z",
  ].join(" ");

  // Find current month index
  const currentIdx = points.findIndex((p) => p.month === currentMonth);

  return (
    <section className="card" style={{ marginBottom: "1rem" }}>
      <div className="section-head">
        <div>
          <h3 style={{ margin: 0, fontSize: "1rem" }}>Net worth over time</h3>
          <p className="hint" style={{ margin: "0.25rem 0 0 0" }}>
            Past = actuals. Future = projections (pessimistic / expected / optimistic). Shaded band
            = range of possible outcomes.
          </p>
        </div>
      </div>

      <div style={{ position: "relative", height: HEIGHT + 60 }}>
        <svg
          width={WIDTH}
          height={HEIGHT}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          style={{ display: "block", margin: "0 auto" }}
        >
          {/* Scenario band */}
          <path d={bandPath} fill="rgba(163, 228, 103, 0.15)" stroke="none" />

          {/* Pessimistic line */}
          <path
            d={pessimisticPath}
            fill="none"
            stroke="#b91c1c"
            strokeWidth={1.5}
            strokeDasharray="4 4"
            opacity={0.6}
          />

          {/* Optimistic line */}
          <path
            d={optimisticPath}
            fill="none"
            stroke="#15803d"
            strokeWidth={1.5}
            strokeDasharray="4 4"
            opacity={0.6}
          />

          {/* Expected line */}
          <path
            d={expectedPath}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Current month marker */}
          {currentIdx >= 0 && (
            <circle
              cx={xScale(currentIdx)}
              cy={yScale(points[currentIdx].expected)}
              r={5}
              fill="var(--accent)"
              stroke="var(--ink)"
              strokeWidth={1.5}
            />
          )}

          {/* Y axis labels */}
          {[-1, 0, 1, 2, 3, 4].map((k) => {
            const val = yMin + (yRange + yPad * 2) * (k / 4);
            if (val < yMin || val > yMax) return null;
            const y = yScale(val);
            return (
              <g key={k}>
                <text
                  x={PADDING.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="var(--muted)"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  {fmtMoney(val).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
                </text>
                <line
                  x1={PADDING.left - 4}
                  x2={PADDING.left}
                  y1={y}
                  y2={y}
                  stroke="var(--border)"
                  strokeWidth={1}
                />
              </g>
            );
          })}

          {/* X axis labels */}
          {points
            .filter((_, i) => i % Math.max(1, Math.floor(points.length / 4)) === 0)
            .map((p) => {
              const x = xScale(points.indexOf(p));
              const isCurrent = p.month === currentMonth;
              return (
                <g key={p.month}>
                  <text
                    x={x}
                    y={HEIGHT - 6}
                    textAnchor="middle"
                    fill={isCurrent ? "var(--accent)" : "var(--muted)"}
                    fontSize="10"
                    fontWeight={isCurrent ? 600 : 400}
                  >
                    {monthLabel(p.month).slice(0, 5)}
                  </text>
                  <line
                    x1={x}
                    x2={x}
                    y1={HEIGHT - PADDING.bottom + 4}
                    y2={HEIGHT - PADDING.bottom + 8}
                    stroke={isCurrent ? "var(--accent)" : "var(--border)"}
                    strokeWidth={1.5}
                  />
                </g>
              );
            })}
        </svg>

        {/* Legend */}
        <div
          style={{
            position: "absolute",
            bottom: 8,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
            gap: "1rem",
            fontSize: "0.8125rem",
          }}
        >
          <span style={{ display: "flex", alignItems: "center", gap: "0.375rem" }}>
            <span
              style={{
                display: "inline-block",
                width: "12px",
                height: "12px",
                background: "rgba(163, 228, 103, 0.15)",
                borderRadius: "2px",
              }}
            />
            Possible range
          </span>
          <span style={{ display: "flex", alignItems: "center", gap: "0.375rem" }}>
            <span
              style={{
                display: "inline-block",
                width: "12px",
                height: "2px",
                background: "#b91c1c",
              }}
            />
            Pessimistic
          </span>
          <span style={{ display: "flex", alignItems: "center", gap: "0.375rem" }}>
            <span
              style={{
                display: "inline-block",
                width: "12px",
                height: "2px",
                background: "var(--accent)",
              }}
            />
            Expected
          </span>
          <span style={{ display: "flex", alignItems: "center", gap: "0.375rem" }}>
            <span
              style={{
                display: "inline-block",
                width: "12px",
                height: "2px",
                background: "#15803d",
              }}
            />
            Optimistic
          </span>
        </div>
      </div>

      {/* Current value cue */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginTop: "0.5rem",
          fontSize: "0.875rem",
          color: "var(--muted)",
        }}
      >
        <span>
          This month ({monthLabel(currentMonth)}):{" "}
          <span style={{ fontWeight: 700, color: "var(--ink)" }}>
            {fmtMoney(statement.networth)}
          </span>
        </span>
        <span>
          Trend:{" "}
          <span
            style={{
              fontWeight: 600,
              color:
                points.length >= 2
                  ? points[points.length - 1].expected >= points[points.length - 2].expected
                    ? "#15803d"
                    : "#b91c1c"
                  : "var(--muted)",
            }}
          >
            {points.length >= 2
              ? points[points.length - 1].expected >= points[points.length - 2].expected
                ? "↑ improving"
                : "↓ declining"
              : "—"}
          </span>
        </span>
      </div>
    </section>
  );
}

function buildChartPoints(history: MonthlyNetworth[], currentMonth: string): ChartPoint[] {
  const months = history.map((h) => h.month);
  const futureMonths = 6; // project 6 months ahead
  const allMonths = [...months];

  // Add future months
  const [cy, cm] = currentMonth.split("-").map(Number);
  for (let i = 1; i <= futureMonths; i++) {
    const d = new Date(cy, cm - 1 + i, 1);
    allMonths.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }

  // Compute 3-month moving average for income and expenses
  const incomeByMonth = new Map<string, number>();
  const expenseByMonth = new Map<string, number>();

  for (const h of history) {
    incomeByMonth.set(h.month, h.totalAssets); // rough proxy
    expenseByMonth.set(h.month, h.totalExpenses);
  }

  // 3-month moving average
  const movingAvg = (values: number[], idx: number): number => {
    const start = Math.max(0, idx - 2);
    const window = values.slice(start, idx + 1);
    return window.reduce((s, v) => s + v, 0) / window.length;
  };

  const incomeValues = history.map((h) => h.totalAssets);
  const expenseValues = history.map((h) => h.totalExpenses);

  const lastIdx = history.length - 1;
  const avgIncome = movingAvg(incomeValues, lastIdx);
  const avgExpense = movingAvg(expenseValues, lastIdx);
  const minIncome = Math.min(...incomeValues.slice(Math.max(0, lastIdx - 2)));
  const maxIncome = Math.max(...incomeValues.slice(Math.max(0, lastIdx - 2)));
  const minExpense = Math.min(...expenseValues.slice(Math.max(0, lastIdx - 2)));
  const maxExpense = Math.max(...expenseValues.slice(Math.max(0, lastIdx - 2)));

  const currentNetWorth = history[lastIdx]?.networth ?? 0;

  return allMonths.map((month, i) => {
    const hist = history.find((h) => h.month === month);
    const isFuture = !hist;

    let pessimistic: number, expected: number, optimistic: number;

    if (isFuture) {
      // Project forward from current net worth
      const monthsForward = i - lastIdx;
      const base = currentNetWorth;

      // Pessimistic: min income - max expenses
      const pessMonthly = minIncome - maxExpense;
      // Expected: avg income - avg expenses
      const expMonthly = avgIncome - avgExpense;
      // Optimistic: max income - min expenses
      const optMonthly = maxIncome - minExpense;

      pessimistic = base + pessMonthly * monthsForward;
      expected = base + expMonthly * monthsForward;
      optimistic = base + optMonthly * monthsForward;
    } else {
      pessimistic = expected = optimistic = hist.networth;
    }

    return {
      month,
      actual: isFuture ? null : hist.networth,
      pessimistic,
      expected,
      optimistic,
    };
  });
}
