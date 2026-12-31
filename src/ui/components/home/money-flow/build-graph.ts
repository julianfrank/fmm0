// src/ui/components/home/money-flow/build-graph.ts
// Pure Sankey graph builder (no React).
import type { MoneyFlow } from "../../../../core/controller";
import {
  COL_X,
  GAP,
  H,
  MIN_NODE_H,
  NODE_W,
  PAD_Y,
  type SankeyGraph,
  type SankeyLink,
  type SankeyNode,
} from "./types";

function clampPos(n: number): number {
  return n < 0 ? 0 : n;
}

function idPart(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "member"
  );
}

function nodeColor(kind: SankeyNode["kind"], id: string): string {
  if (id === "carry-forward") return "var(--ink-muted, #6b7280)";
  if (id.startsWith("income-") || id === "money-in") return "var(--accent, #a3e467)";
  if (id === "available") return "var(--ink, #1f2937)";
  if (id.startsWith("expense-member-") || id === "expenses") return "#f59a8c";
  if (id === "fixed-spend") return "#f28b82";
  if (id === "variable-spend") return "#f6b26b";
  if (id === "savings-debt") return "#7dcf9a";
  if (id === "leftover") return "#9ca3af";
  if (id === "overspent") return "#ef6a5a";
  if (kind === "goal") return "#6fb6ff";
  return "var(--accent, #a3e467)";
}

export function pct(actual: number, budgeted: number): number {
  if (budgeted <= 0) return actual > 0 ? 100 : 0;
  return Math.round((actual / budgeted) * 100);
}

function addLink(
  links: SankeyLink[],
  source: string,
  target: string,
  value: number,
  color: string,
) {
  if (value <= 0.01) return;
  links.push({ source, target, value, color });
}

function nodeTotals(links: SankeyLink[]): (id: string) => number {
  const inVals = new Map<string, number>();
  const outVals = new Map<string, number>();
  for (const l of links) {
    inVals.set(l.target, (inVals.get(l.target) || 0) + l.value);
    outVals.set(l.source, (outVals.get(l.source) || 0) + l.value);
  }
  return (id) => Math.max(inVals.get(id) || 0, outVals.get(id) || 0);
}

function layout(defs: Array<Omit<SankeyNode, "y" | "h">>): SankeyNode[] {
  const byCol = new Map<number, Array<Omit<SankeyNode, "y" | "h">>>();
  for (const n of defs) {
    if (!byCol.has(n.col)) byCol.set(n.col, []);
    byCol.get(n.col)!.push(n);
  }
  const nodes: SankeyNode[] = [];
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
  return nodes;
}

export function buildMoneyFlowGraph(flow: MoneyFlow): SankeyGraph {
  const links: SankeyLink[] = [];
  const overspent = flow.leftOver < 0 ? Math.abs(flow.leftOver) : 0;
  const leftOverPos = flow.leftOver > 0 ? flow.leftOver : 0;
  const fixed = flow.buckets.find((b) => b.id === "fixed-spend");
  const variable = flow.buckets.find((b) => b.id === "variable-spend");
  const savingsActual = clampPos(flow.buckets.find((b) => b.id === "savings-debt")?.actual || 0);
  const hasMemberExpenses = flow.expensesByMember.length > 0;

  addLink(
    links,
    "carry-forward",
    "available",
    clampPos(flow.carryForward),
    "rgba(107,114,128,0.35)",
  );
  if (flow.incomeByMember.length > 0) {
    for (const m of flow.incomeByMember)
      addLink(
        links,
        `income-${idPart(m.name)}`,
        "available",
        clampPos(m.amount),
        "rgba(163,228,103,0.45)",
      );
  } else {
    addLink(links, "money-in", "available", clampPos(flow.moneyIn), "rgba(163,228,103,0.45)");
  }
  addLink(links, "overspent", "available", overspent, "rgba(239,106,90,0.35)");

  if (hasMemberExpenses) {
    for (const m of flow.expensesByMember)
      addLink(
        links,
        "available",
        `expense-member-${idPart(m.name)}`,
        clampPos(m.amount),
        "rgba(242,139,130,0.45)",
      );
    const total = flow.expensesTotal || 1;
    const fixedShare = (fixed?.actual || 0) / total;
    const variableShare = (variable?.actual || 0) / total;
    for (const m of flow.expensesByMember) {
      addLink(
        links,
        `expense-member-${idPart(m.name)}`,
        "fixed-spend",
        clampPos(m.amount * fixedShare),
        "rgba(242,139,130,0.35)",
      );
      addLink(
        links,
        `expense-member-${idPart(m.name)}`,
        "variable-spend",
        clampPos(m.amount * variableShare),
        "rgba(246,178,107,0.35)",
      );
    }
  } else {
    addLink(links, "available", "expenses", clampPos(flow.expensesTotal), "rgba(242,139,130,0.45)");
    addLink(
      links,
      "expenses",
      "fixed-spend",
      clampPos(fixed?.actual || 0),
      "rgba(242,139,130,0.45)",
    );
    addLink(
      links,
      "expenses",
      "variable-spend",
      clampPos(variable?.actual || 0),
      "rgba(246,178,107,0.45)",
    );
  }

  addLink(links, "available", "savings-debt", savingsActual, "rgba(125,207,154,0.45)");
  addLink(links, "available", "leftover", leftOverPos, "rgba(156,163,175,0.35)");

  if (flow.goals.length > 0 && savingsActual > 0) {
    const totalSaved = flow.goals.reduce((s, g) => s + g.saved, 0);
    let assigned = 0;
    for (const g of flow.goals) {
      const share =
        totalSaved > 0 ? (g.saved / totalSaved) * savingsActual : savingsActual / flow.goals.length;
      const v = Math.min(Math.max(share, 0), Math.max(savingsActual - assigned, 0));
      addLink(links, "savings-debt", `goal-${g.id}`, v, "rgba(111,182,255,0.45)");
      assigned += v;
    }
    addLink(
      links,
      "savings-debt",
      "goal-unassigned",
      Math.max(0, savingsActual - assigned),
      "rgba(156,163,175,0.30)",
    );
  } else if (savingsActual > 0 && flow.goals.length === 0) {
    addLink(links, "savings-debt", "goal-unassigned", savingsActual, "rgba(156,163,175,0.30)");
  }

  const nodeVal = nodeTotals(links);
  const defs: Array<Omit<SankeyNode, "y" | "h">> = [];
  const def = (
    id: string,
    label: string,
    col: number,
    kind: SankeyNode["kind"],
    value: number,
    extra?: Partial<SankeyNode>,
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
    defs.push({
      id,
      label: g.name,
      col: 3,
      kind: "goal",
      value: Math.max(nodeVal(id), g.saved, 1),
      color: nodeColor("goal", id),
      actual: g.saved,
      target: g.target,
    });
  }
  if (nodeVal("goal-unassigned") > 0)
    def("goal-unassigned", "Not assigned to a goal", 3, "leftover", nodeVal("goal-unassigned"));

  const nodes = layout(defs);
  const ids = new Set(nodes.map((n) => n.id));
  return {
    nodes,
    links: links.filter((l) => ids.has(l.source) && ids.has(l.target) && l.value > 0.01),
  };
}

export function linkPath(
  s: SankeyNode,
  t: SankeyNode,
  sOff: number,
  tOff: number,
  sH: number,
  tH: number,
): string {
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
