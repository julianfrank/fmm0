// src/ui/components/home/money-flow/SankeySvg.tsx
import { fmtCompact } from "../../../format";
import type { MoneyFlow } from "../../../../core/controller";
import { buildMoneyFlowGraph, linkPath, pct } from "./build-graph";
import { COL_X, H, NODE_W, W } from "./types";

export function SankeySvg({ flow }: { flow: MoneyFlow }) {
  const { nodes, links } = buildMoneyFlowGraph(flow);
  const outOff = new Map<string, number>();
  const inOff = new Map<string, number>();
  const nodeById = new Map(nodes.map((nd) => [nd.id, nd]));

  const linkShapes = links.map((l, i) => {
    const s = nodeById.get(l.source);
    const t = nodeById.get(l.target);
    if (!s || !t) return null;
    const sTotal = links.filter((x) => x.source === s.id).reduce((a, x) => a + x.value, 0) || 1;
    const tTotal = links.filter((x) => x.target === t.id).reduce((a, x) => a + x.value, 0) || 1;
    const sH = (l.value / sTotal) * s.h;
    const tH = (l.value / tTotal) * t.h;
    const sOff = outOff.get(s.id) || 0;
    const tOff = inOff.get(t.id) || 0;
    outOff.set(s.id, sOff + sH);
    inOff.set(t.id, tOff + tH);
    return (
      <path
        key={`${l.source}-${l.target}-${i}`}
        d={linkPath(s, t, sOff, tOff, sH, tH)}
        fill={l.color}
      />
    );
  });

  return (
    <div
      className="money-flow-chart"
      role="img"
      aria-label={`Money flow Sankey for ${flow.periodLabel}`}
    >
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" className="money-flow-svg">
        {linkShapes}
        {nodes.map((nd) => {
          const x = COL_X[nd.col];
          const showBudget = nd.kind === "budget" && nd.budgeted !== undefined;
          const showGoal = nd.kind === "goal" && nd.target !== undefined;
          const progress = showBudget
            ? nd.budgeted! > 0
              ? Math.min((nd.actual || 0) / nd.budgeted!, 1)
              : (nd.actual || 0) > 0
                ? 1
                : 0
            : showGoal
              ? nd.target! > 0
                ? Math.min((nd.actual || 0) / nd.target!, 1)
                : 0
              : 0;
          const pctLabel = showBudget
            ? `${pct(nd.actual || 0, nd.budgeted || 0)}%`
            : showGoal
              ? `${pct(nd.actual || 0, nd.target || 0)}%`
              : null;
          const rawValue =
            nd.id === "overspent"
              ? -Math.abs(nd.value)
              : nd.id === "leftover"
                ? flow.leftOver
                : nd.value;
          const valueLabel = showBudget
            ? `${fmtCompact(nd.actual || 0)} / ${fmtCompact(nd.budgeted || 0)}`
            : showGoal
              ? `${fmtCompact(nd.actual || 0)} / ${fmtCompact(nd.target || 0)}`
              : fmtCompact(rawValue);

          return (
            <g key={nd.id} transform={`translate(${x}, ${nd.y})`}>
              <rect width={NODE_W} height={nd.h} rx={5} fill={nd.color} opacity={0.2} />
              {showBudget || showGoal ? (
                <rect
                  width={NODE_W}
                  height={Math.max(0, nd.h * progress)}
                  rx={5}
                  fill={nd.color}
                  opacity={0.9}
                />
              ) : (
                <rect width={NODE_W} height={nd.h} rx={5} fill={nd.color} opacity={0.85} />
              )}
              <text x={NODE_W + 8} y={Math.max(12, nd.h / 2 - 2)} className="flow-node-label">
                {nd.label}
              </text>
              <text x={NODE_W + 8} y={Math.max(26, nd.h / 2 + 12)} className="flow-node-value">
                {valueLabel}
                {pctLabel ? ` • ${pctLabel}` : ""}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
