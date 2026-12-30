// src/core/format.ts
// Date primitives used by core logic (networth, controller).
// Display formatting lives in ui/format.ts — the two sides of the seam keep
// their own primitives rather than reaching across.

export const todayISO = (): string => new Date().toISOString().slice(0, 10);

export const thisMonth = (): string => new Date().toISOString().slice(0, 7);
