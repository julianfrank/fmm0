// src/utils/format.ts
// Small formatting helpers shared across the UI.

export const fmtMoney = (n: number): string =>
  n.toLocaleString(undefined, { maximumFractionDigits: 2, minimumFractionDigits: 0 });

export const fmtSigned = (n: number): string =>
  `${n > 0 ? '+' : n < 0 ? '-' : ''}${fmtMoney(Math.abs(n))}`;

export const monthLabel = (ym: string): string => {
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) return ym;
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, {
    month: 'short',
    year: 'numeric',
  });
};

export const dateLabel = (iso: string): string => {
  const d = new Date(iso + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
};

export const todayISO = (): string => new Date().toISOString().slice(0, 10);

export const thisMonth = (): string => new Date().toISOString().slice(0, 7);

export const greeting = (): string => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};

export const initials = (name: string): string => {
  const n = name.trim();
  if (!n) return '?';
  return n
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
};
