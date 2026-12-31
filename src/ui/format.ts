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

/** Compact international money: 950 -> 950, 3_000 -> 3K, 3_463_000 -> 3.5M. */
export const fmtCompact = (n: number): string => {
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(n);
  const units: Array<{ v: number; s: string }> = [
    { v: 1_000_000_000_000, s: "T" },
    { v: 1_000_000_000, s: "B" },
    { v: 1_000_000, s: "M" },
    { v: 1_000, s: "K" },
  ];
  for (const u of units) {
    if (abs >= u.v) {
      const scaled = abs / u.v;
      const digits = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 1;
      const rounded = Number(scaled.toFixed(digits));
      // avoid "1000K" style drift
      const clean = Number(rounded.toPrecision(3));
      return `${sign}${stripTrailingZero(clean)}${u.s}`;
    }
  }
  if (Number.isInteger(abs)) return `${sign}${abs}`;
  return `${sign}${Number(abs.toFixed(2))}`;
};

function stripTrailingZero(n: number): string {
  const s = n.toFixed(2);
  return s.replace(/\.0+$|(\.\d*[1-9])0+$/, "$1");
}

export const fmtCompactSigned = (n: number): string =>
  `${n > 0 ? "+" : n < 0 ? "-" : ""}${fmtCompact(Math.abs(n))}`;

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
