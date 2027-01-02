// Public types for the controller seam.
// UI imports these via ../core/controller (re-exported from index.ts).

import { chatWithFallback } from "../ai";
import { checkBrowserAIAvailability } from "../ai/browserai";
import { currentStatement } from "../networth";
import { analyzePDFStatement } from "../pdf-import";
import { decodeExportPayload, storage } from "../storage";
import type { Asset, Expense, FinancialData, MonthlyNetworth } from "../types";
import type { AiProvider } from "../ai/types";

export type Screen = "loading" | "setup" | "unlock" | "ready";

export interface SheetState<T> {
  open: boolean;
  editing: T | null;
}

export type ImportRecord = { type: "expense" | "asset"; data: Expense | Asset };

export interface ManualEntry {
  type: "income" | "expense" | "asset";
  amount: number;
  category: string;
  description: string;
  date: string;
  note?: string;
  account?: string;
}

// Re-exported vocabulary the UI needs through the seam.
export type { AiProvider } from "../ai/types";
export { PROVIDER_LABELS, PROVIDER_SHORT_LABELS, PROVIDER_EMOJI } from "../ai/types";
export type { ImportProgress, ImportPreviewItem } from "../pdf-import";
export type { ExtractedTransaction } from "../pdf/types";
export { COACH_SUGGESTIONS, DEFAULT_AI_MODEL } from "../coach";

/** Statement for one month, as produced by core's networth module. */
export type MonthlyStatement = ReturnType<typeof currentStatement>;
/** Request shape accepted by coach.ask (mirrors core's chatWithFallback). */
export type CoachRequest = Parameters<typeof chatWithFallback>[1];
/** Result of a PDF statement analysis. */
export type AnalyzeResult = Awaited<ReturnType<typeof analyzePDFStatement>>;
/** Availability answer from the browser-AI (Chrome Prompt API) module. */
export type BrowserAiAvailability = Awaited<ReturnType<typeof checkBrowserAIAvailability>>;

export interface SheetsState {
  asset: SheetState<Asset>;
  expense: SheetState<Expense>;
  manualEntry: { open: boolean; initial: ManualEntry | null };
}

export interface AiVerificationStatus {
  openrouterVerified: boolean;
  browserAiVerified: boolean;
}

export interface AppSnapshot {
  screen: Screen;
  data: FinancialData | null;
  /** Statement for the current month, derived on every data change. */
  statement: MonthlyStatement | null;
  /** Freshly recomputed net-worth history, derived on every data change. */
  history: MonthlyNetworth[];
  /** Whether any AI provider has been verified/tested and is usable. */
  aiConfigured: boolean;
  /** The provider the app will use first right now (resolved primary), or null. */
  activeProvider: AiProvider | null;
  aiVerification: AiVerificationStatus;
  toast: string | null;
  sheets: SheetsState;
}

export interface ControllerStorage {
  exists(): Promise<boolean>;
  unlock(password: string): Promise<void>;
  lock(): void;
  load(): Promise<FinancialData | null>;
  save(data: FinancialData): Promise<void>;
  wipe(): Promise<void>;
  changePassword(oldPassword: string, newPassword: string): Promise<void>;
  buildExportPayload(data: FinancialData): Promise<Record<string, unknown>>;
}

export interface ControllerDeps {
  storage: ControllerStorage;
  decodeExportPayload: (raw: unknown, password: string) => Promise<Partial<FinancialData>>;
}

export const defaultDeps = (): ControllerDeps => ({
  storage,
  decodeExportPayload,
});

export const EMPTY_SHEETS: SheetsState = {
  asset: { open: false, editing: null },
  expense: { open: false, editing: null },
  manualEntry: { open: false, initial: null },
};

export type Listener = () => void;
