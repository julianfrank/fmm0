// src/ui/components/home/money-flow/types.ts
import type { FlowPeriodKind } from "../../../../core/controller";

export type PeriodOption = { id: FlowPeriodKind; label: string };

export interface SankeyNode {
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

export interface SankeyLink {
  source: string;
  target: string;
  value: number;
  color: string;
}

export interface SankeyGraph {
  nodes: SankeyNode[];
  links: SankeyLink[];
}

export const PERIODS: PeriodOption[] = [
  { id: "this-month", label: "This month" },
  { id: "last-n-months", label: "Last n months" },
  { id: "financial-year", label: "This Financial Year (Apr)" },
  { id: "calendar-year", label: "This Calendar Year" },
  { id: "from-beginning", label: "From beginning" },
];

export const W = 960;
export const H = 420;
export const PAD_X = 18;
export const PAD_Y = 20;
export const NODE_W = 18;
export const COL_X = [PAD_X, 250, 500, 760];
export const MIN_NODE_H = 18;
export const GAP = 14;
