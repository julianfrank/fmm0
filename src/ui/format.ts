// src/ui/format.ts
// Display-only formatting helpers for the UI layer.
//
// These are deliberately UI-local: the seam rule (checkpoint 3) allows UI to
// import only core/controller and core/types, so display formatting lives here.
// The two tiny date helpers are intentionally duplicated from core/format —
// each side of the seam keeps its own primitives rather than reaching across.

export const fmtMoney = (n: number): string =>
  n.toLocaleString(undefined, { maximumFractionDigits: 2, minimumFractionDigits: 0 });

export const fmtSigned = (n: number): string =>
  `${n > 0 ? "+" : n < 0 ? "-" : ""}${fmtMoney(Math.abs(n))}`;

export const monthLabel = (ym: string): string => {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return ym;
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, {
    month: "short",
    year: "numeric",
  });
};

export const dateLabel = (iso: string): string => {
  const d = new Date(iso + "T00:00:00");
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
};

export const todayISO = (): string => new Date().toISOString().slice(0, 10);

export const thisMonth = (): string => new Date().toISOString().slice(0, 7);
