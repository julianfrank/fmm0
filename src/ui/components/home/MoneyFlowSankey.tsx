// src/ui/components/home/MoneyFlowSankey.tsx
// Money-flow Sankey for a selected period. Pure SVG, no external deps.
import { useMemo, useState } from "react";
import type { FinancialData } from "../../../core/types";
import {
  computeMoneyFlow,
  clampN,
  type FlowPeriodKind,
  type MoneyFlow,
} from "../../../core/controller";
import { fmtCompact } from "../../format";

type PeriodOption = { id: FlowPeriodKind; label: string };

const PERIODS: PeriodOption[] = [
  { id: "this-month", label: "This month" },
  { id: "last-n-months", label: "Last n months" },
  { id: "financial-year", label: "This Financial Year (Apr)" },
  { id: "calendar-year", label: "This Calendar Year" },
  { id: "from-beginning", label: "From beginning" },
];

interface Node {
  id: string;
  label: string;
  value: number;
  col: number;
  y: number;
  h: number;
  color: string;
  actual?: number;
  budgeted?: number;
  target?: number;
  kind: "source" | "hub" | "flow" | "budget" | "goal" | "leftover";
}

interface Link {
  source: string;
  target: string;
  value: number;
  color: string;
}

const W = 960;
const H = 420;
const PAD_X = 18;
const PAD_Y = 20;
const NODE_W = 18;
const COL_X = [PAD_X, 250, 500, 760];
const MIN_NODE_H = 18;
const GAP = 14;

function clampPos(n: number): number {
  return n < 0 ? 0 : n;
}

function nodeColor(kind: Node["kind"], id: string): string {
  if (id === "carry-forward") return "var(--ink-muted, #6b7280)";
  if (id.startsWith("income-")) return "var(--accent, #a3e467)";
  if (id === "money-in") return "var(--accent, #a3e467)";
  if (id === "available") return "var(--ink, #1f2937)";
  if (id.startsWith("expense-member-")) return "#f59a8c";
  if (id === "expenses") return "#f59a8c";
  if (id === "fixed-spend") return "#f28b82";
  if (id === "variable-spend") return "#f6b26b";
  if (id === "savings-debt") return "#7dcf9a";
  if (id === "leftover") return "#9ca3af";
  if (id === "overspent") return "#ef6a5a";
  if (kind === "goal") return "#6fb6ff";
  return "var(--accent, #a3e467)";
}

function pct(actual: number, budgeted: number): number {
  if (budgeted <= 0) return actual > 0 ? 100 : 0;
  return Math.round((actual / budgeted) * 100);
}

function idPart(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "member"
  );
}

function build(flow: MoneyFlow): { nodes: Node[]; links: Link[] } {
  const links: Link[] = [];
  const push = (source: string, target: string, value: number, color: string) => {
    if (value <= 0.01) return;
    links.push({ source, target, value, color });
  };

  const overspent = flow.leftOver < 0 ? Math.abs(flow.leftOver) : 0;
  const leftOverPos = flow.leftOver > 0 ? flow.leftOver : 0;
  const fixed = flow.buckets.find((b) => b.id === "fixed-spend");
  const variable = flow.buckets.find((b) => b.id === "variable-spend");
  const savingsActual = clampPos(flow.buckets.find((b) => b.id === "savings-debt")?.actual || 0);

  // Sources -> available (income split by member)
  push("carry-forward", "available", clampPos(flow.carryForward), "rgba(107,114,128,0.35)");
  if (flow.incomeByMember.length > 0) {
    for (const m of flow.incomeByMember) {
      push(`income-${idPart(m.name)}`, "available", clampPos(m.amount), "rgba(163,228,103,0.45)");
    }
  } else {
    push("money-in", "available", clampPos(flow.moneyIn), "rgba(163,228,103,0.45)");
  }
  push("overspent", "available", overspent, "rgba(239,106,90,0.35)");

  // Available -> expenses/savings/leftover (expenses split by member)
  const hasMemberExpenses = flow.expensesByMember.length > 0;
  if (hasMemberExpenses) {
    for (const m of flow.expensesByMember) {
      push(
        "available",
        `expense-member-${idPart(m.name)}`,
        clampPos(m.amount),
        "rgba(242,139,130,0.45)",
      );
    }
    // Distribute member expenses into fixed/variable buckets proportionally.
    const total = flow.expensesTotal || 1;
    const fixedShare = (fixed?.actual || 0) / total;
    const variableShare = (variable?.actual || 0) / total;
    for (const m of flow.expensesByMember) {
      const mFixed = m.amount * fixedShare;
      const mVariable = m.amount * variableShare;
      push(
        `expense-member-${idPart(m.name)}`,
        "fixed-spend",
        clampPos(mFixed),
        "rgba(242,139,130,0.35)",
      );
      push(
        `expense-member-${idPart(m.name)}`,
        "variable-spend",
        clampPos(mVariable),
        "rgba(246,178,107,0.35)",
      );
    }
  } else {
    push("available", "expenses", clampPos(flow.expensesTotal), "rgba(242,139,130,0.45)");
    push("expenses", "fixed-spend", clampPos(fixed?.actual || 0), "rgba(242,139,130,0.45)");
    push("expenses", "variable-spend", clampPos(variable?.actual || 0), "rgba(246,178,107,0.45)");
  }

  push("available", "savings-debt", savingsActual, "rgba(125,207,154,0.45)");
  push("available", "leftover", leftOverPos, "rgba(156,163,175,0.35)");

  if (flow.goals.length > 0 && savingsActual > 0) {
    const totalSaved = flow.goals.reduce((s, g) => s + g.saved, 0);
    let assigned = 0;
    for (const g of flow.goals) {
      const share =
        totalSaved > 0 ? (g.saved / totalSaved) * savingsActual : savingsActual / flow.goals.length;
      const v = Math.min(Math.max(share, 0), Math.max(savingsActual - assigned, 0));
      push("savings-debt", `goal-${g.id}`, v, "rgba(111,182,255,0.45)");
      assigned += v;
    }
    push(
      "savings-debt",
      "goal-unassigned",
      Math.max(0, savingsActual - assigned),
      "rgba(156,163,175,0.30)",
    );
  } else if (savingsActual > 0 && flow.goals.length === 0) {
    push("savings-debt", "goal-unassigned", savingsActual, "rgba(156,163,175,0.30)");
  }

  const inVals = new Map<string, number>();
  const outVals = new Map<string, number>();
  for (const l of links) {
    inVals.set(l.target, (inVals.get(l.target) || 0) + l.value);
    outVals.set(l.source, (outVals.get(l.source) || 0) + l.value);
  }
  const nodeVal = (id: string) => Math.max(inVals.get(id) || 0, outVals.get(id) || 0);

  const defs: Array<Omit<Node, "y" | "h">> = [];
  const def = (
    id: string,
    label: string,
    col: number,
    kind: Node["kind"],
    value: number,
    extra?: Partial<Node>,
  ) => {
    if (value <= 0.01 && id !== "available") return;
    defs.push({
      id,
      label,
      col,
      kind,
      value: Math.max(value, 0),
      color: nodeColor(kind, id),
      ...extra,
    });
  };

  def("carry-forward", "Carry forward", 0, "source", clampPos(flow.carryForward));
  if (flow.incomeByMember.length > 0) {
    for (const m of flow.incomeByMember)
      def(`income-${idPart(m.name)}`, m.name, 0, "source", clampPos(m.amount));
  } else {
    def("money-in", "Money in", 0, "source", clampPos(flow.moneyIn));
  }
  def("overspent", "Over budget", 0, "source", overspent);
  def("available", "Available", 1, "hub", Math.max(nodeVal("available"), flow.available, 0));

  if (hasMemberExpenses) {
    for (const m of flow.expensesByMember)
      def(`expense-member-${idPart(m.name)}`, m.name, 2, "flow", clampPos(m.amount));
  } else {
    def("expenses", "Expenses", 2, "flow", clampPos(flow.expensesTotal));
  }

  def("savings-debt", "Savings & debt", 2, "budget", savingsActual, {
    actual: flow.buckets.find((b) => b.id === "savings-debt")?.actual || 0,
    budgeted: flow.buckets.find((b) => b.id === "savings-debt")?.budgeted || 0,
  });
  def("leftover", "Left over", 2, "leftover", leftOverPos);

  def("fixed-spend", "Fixed spend", 3, "budget", clampPos(fixed?.actual || 0), {
    actual: fixed?.actual || 0,
    budgeted: fixed?.budgeted || 0,
  });
  def("variable-spend", "Variable spend", 3, "budget", clampPos(variable?.actual || 0), {
    actual: variable?.actual || 0,
    budgeted: variable?.budgeted || 0,
  });

  for (const g of flow.goals) {
    const id = `goal-${g.id}`;
    const linked = nodeVal(id);
    defs.push({
      id,
      label: g.name,
      col: 3,
      kind: "goal",
      value: Math.max(linked, g.saved, 1),
      color: nodeColor("goal", id),
      actual: g.saved,
      target: g.target,
    });
  }
  if (nodeVal("goal-unassigned") > 0)
    def("goal-unassigned", "Not assigned to a goal", 3, "leftover", nodeVal("goal-unassigned"));

  const byCol = new Map<number, Array<Omit<Node, "y" | "h">>>();
  for (const n of defs) {
    if (!byCol.has(n.col)) byCol.set(n.col, []);
    byCol.get(n.col)!.push(n);
  }
  const nodes: Node[] = [];
  const usableH = H - PAD_Y * 2;
  for (const [col, colNodes] of byCol.entries()) {
    const totalVal = colNodes.reduce((s, n) => s + Math.max(n.value, 0), 0) || 1;
    const gaps = GAP * Math.max(0, colNodes.length - 1);
    const avail = Math.max(usableH - gaps, colNodes.length * MIN_NODE_H);
    let y = PAD_Y;
    for (const n of colNodes) {
      const h = Math.max(MIN_NODE_H, (Math.max(n.value, 0) / totalVal) * avail);
      nodes.push({ ...n, y, h });
      y += h + GAP;
    }
    const colOnly = nodes.filter((x) => x.col === col);
    const used = (colOnly.at(-1)?.y || PAD_Y) + (colOnly.at(-1)?.h || 0) - PAD_Y;
    const offset = Math.max(0, (usableH - used) / 2);
    for (const n of colOnly) n.y += offset;
  }

  const ids = new Set(nodes.map((n) => n.id));
  const validLinks = links.filter((l) => ids.has(l.source) && ids.has(l.target) && l.value > 0.01);
  return { nodes, links: validLinks };
}

function linkPath(s: Node, t: Node, sOff: number, tOff: number, sH: number, tH: number): string {
  const x0 = COL_X[s.col] + NODE_W;
  const x1 = COL_X[t.col];
  const y0 = s.y + sOff;
  const y1 = t.y + tOff;
  const c = (x1 - x0) * 0.45;
  return [
    `M ${x0} ${y0}`,
    `C ${x0 + c} ${y0}, ${x1 - c} ${y1}, ${x1} ${y1}`,
    `L ${x1} ${y1 + tH}`,
    `C ${x1 - c} ${y1 + tH}, ${x0 + c} ${y0 + sH}, ${x0} ${y0 + sH}`,
    "Z",
  ].join(" ");
}

export function MoneyFlowSankey({ data }: { data: FinancialData }) {
  const [periodKind, setPeriodKind] = useState<FlowPeriodKind>("this-month");
  const [n, setN] = useState(3);

  const flow = useMemo(
    () => computeMoneyFlow(data, { kind: periodKind, n: clampN(n) }),
    [data, periodKind, n],
  );
  const { nodes, links } = useMemo(() => build(flow), [flow]);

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
        <div className="money-flow-controls">
          <label className="budget-month-label" htmlFor="flow-period">
            Period
            <select
              id="flow-period"
              className="budget-month-input"
              value={periodKind}
              onChange={(e) => setPeriodKind(e.target.value as FlowPeriodKind)}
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
                onChange={(e) => setN(Number(e.target.value))}
              />
            </label>
          ) : null}
        </div>
      </div>

      {!hasData ? (
        <div className="empty" style={{ height: 220 }}>
          No money flow yet for this period. Add income, expenses, or goals to see it.
        </div>
      ) : (
        <div
          className="money-flow-chart"
          role="img"
          aria-label={`Money flow Sankey for ${flow.periodLabel}`}
        >
          <svg
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="xMidYMid meet"
            className="money-flow-svg"
          >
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
