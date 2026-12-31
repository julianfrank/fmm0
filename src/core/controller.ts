// src/core/controller.ts
// THE interface between UI and core: a React-free app controller.
//
// Contract (enforced by lint from checkpoint 3):
//   UI may import ONLY this module and ./types from core.
//   Everything else in core is an internal seam behind this controller.
//
// Shape: one subscribe()/getSnapshot() pair for useSyncExternalStore, plus
// cohesive sub-objects (session, finance, sheets, coach, importExport,
// settings, browserAi) backed by core services. Derived data (statement,
// history, aiConfigured) is computed once per data change and carried in the
// snapshot so components render instead of recompute.

import { chatWithFallback, isAnyProviderConfigured } from "./ai";
import {
  checkBrowserAIAvailability,
  downloadBrowserAIModel,
  testBrowserAIConfig,
} from "./ai/browserai";
import { askAI, DEFAULT_AI_MODEL, fetchAIModels, localAnswer } from "./coach";
import { todayISO } from "./format";
import { ensureMembersFromData, mergeMembersInData, renameMemberInData } from "./members";
import { currentStatement, recomputeHistory } from "./networth";
import { analyzePDFStatement } from "./pdf-import";
import type { ExtractedTransaction } from "./pdf/types";
import type { ImportProgress } from "./pdf-import";
import { emptyFinancialData, normalizeData, storage, decodeExportPayload } from "./storage";
import {
  uid,
  type Asset,
  type Expense,
  type FinancialData,
  type MonthlyNetworth,
  type PdfExtract,
} from "./types";

// ---------------------------------------------------------------------------
// Interface types (formerly in ui/types.ts — they belong to this interface)
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Re-exported vocabulary the UI needs through the seam
// ---------------------------------------------------------------------------

export type { AiProvider } from "./ai/types";
export { PROVIDER_LABELS } from "./ai/types";
export type { ImportProgress, ImportPreviewItem } from "./pdf-import";
export type { ExtractedTransaction } from "./pdf/types";
export { COACH_SUGGESTIONS, DEFAULT_AI_MODEL } from "./coach";

/** Statement for one month, as produced by core's networth module. */
export type MonthlyStatement = ReturnType<typeof currentStatement>;
/** Request shape accepted by coach.ask (mirrors core's chatWithFallback). */
export type CoachRequest = Parameters<typeof chatWithFallback>[1];
/** Result of a PDF statement analysis. */
export type AnalyzeResult = Awaited<ReturnType<typeof analyzePDFStatement>>;
/** Availability answer from the browser-AI (Chrome Prompt API) module. */
export type BrowserAiAvailability = Awaited<ReturnType<typeof checkBrowserAIAvailability>>;

// ---------------------------------------------------------------------------
// Snapshot
// ---------------------------------------------------------------------------

export interface SheetsState {
  asset: SheetState<Asset>;
  expense: SheetState<Expense>;
  manualEntry: { open: boolean; initial: ManualEntry | null };
}

export interface AppSnapshot {
  screen: Screen;
  data: FinancialData | null;
  /** Statement for the current month, derived on every data change. */
  statement: MonthlyStatement | null;
  /** Freshly recomputed net-worth history, derived on every data change. */
  history: MonthlyNetworth[];
  /** Whether any AI provider (OpenRouter key or browser AI) is usable. */
  aiConfigured: boolean;
  toast: string | null;
  sheets: SheetsState;
}

// ---------------------------------------------------------------------------
// Dependencies (injectable so tests run headlessly against fakes)
// ---------------------------------------------------------------------------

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

const defaultDeps = (): ControllerDeps => ({
  storage,
  decodeExportPayload,
});

// ---------------------------------------------------------------------------
// The controller
// ---------------------------------------------------------------------------

type Listener = () => void;

const EMPTY_SHEETS: SheetsState = {
  asset: { open: false, editing: null },
  expense: { open: false, editing: null },
  manualEntry: { open: false, initial: null },
};

export class AppController {
  private listeners = new Set<Listener>();
  private dataRef: FinancialData | null = null;
  private saveQueue: Promise<void> = Promise.resolve();
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private _state: AppSnapshot = {
    screen: "loading",
    data: null,
    statement: null,
    history: [],
    aiConfigured: false,
    toast: null,
    sheets: EMPTY_SHEETS,
  };

  // ---- external seam: subscription + immutable snapshot ----

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): AppSnapshot => this._state;

  private setState(patch: Partial<AppSnapshot>): void {
    this._state = { ...this._state, ...patch };
    for (const listener of this.listeners) listener();
  }

  private readonly deps: ControllerDeps;

  constructor(deps: ControllerDeps = defaultDeps()) {
    this.deps = deps;
    void this.init();
  }

  private async init(): Promise<void> {
    try {
      const exists = await this.deps.storage.exists();
      this.setState({ screen: exists ? "unlock" : "setup" });
    } catch {
      this.setState({ screen: "setup" });
    }
  }

  /** Adopt loaded/committed data: mirror it, derive, and move the screen. */
  private adoptData(data: FinancialData | null, screen: Screen): void {
    this.dataRef = data;
    this.setState({ data, screen, ...this.derive(data) });
  }

  private derive(
    data: FinancialData | null,
  ): Pick<AppSnapshot, "statement" | "history" | "aiConfigured"> {
    if (!data) return { statement: null, history: [], aiConfigured: false };
    return {
      statement: currentStatement(data),
      history: recomputeHistory(data),
      aiConfigured: isAnyProviderConfigured(data),
    };
  }

  /**
   * Apply an updater to the current data: normalize members, recompute history
   * once, update the snapshot, and persist through a serialized save queue
   * (an older slow encryption can never overwrite a newer save).
   */
  private async commit(updater: (d: FinancialData) => FinancialData): Promise<void> {
    const current = this.dataRef;
    if (!current) return;
    let next = updater(current);
    next = ensureMembersFromData(next);
    const history = recomputeHistory(next);
    next.networthHistory = history;
    this.dataRef = next;
    this.setState({
      data: next,
      history,
      statement: currentStatement(next),
      aiConfigured: isAnyProviderConfigured(next),
    });
    this.saveQueue = this.saveQueue
      .catch(() => {})
      .then(async () => {
        try {
          await this.deps.storage.save(next);
        } catch {
          this.showToast("Could not save - your change is local only.");
        }
      });
    await this.saveQueue;
  }

  // ---- toast ----

  showToast = (message: string): void => {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.setState({ toast: message });
    this.toastTimer = setTimeout(() => {
      this.toastTimer = null;
      this.setState({ toast: null });
    }, 2400);
  };

  // ---- session: vault lifecycle ----

  readonly session = {
    /** First run: create the vault, save initial data, unlock the app. */
    setup: async (password: string, name: string): Promise<void> => {
      const s = this.deps.storage;
      await s.wipe(); // new user: no leftover session or OpenRouter key
      await s.unlock(password);
      const data = emptyFinancialData();
      data.profile = { name: name.trim() || "Friend" };
      await s.save(data);
      this.adoptData(data, "ready");
    },

    /**
     * First run: create the vault from an exported FMM JSON backup.
     * The export password becomes the vault password on this device.
     */
    setupFromImport: async (raw: unknown, password: string): Promise<void> => {
      const s = this.deps.storage;
      const decoded = await this.deps.decodeExportPayload(raw, password);
      const normalized = normalizeData(decoded as Partial<FinancialData>);
      await s.wipe(); // new user: no leftover session or OpenRouter key
      await s.unlock(password);
      await s.save(normalized);
      this.adoptData(normalized, "ready");
    },

    /** Unlock with the existing password; throws WRONG_PASSWORD / NO_DATA. */
    unlock: async (password: string): Promise<void> => {
      const s = this.deps.storage;
      try {
        await s.unlock(password);
        const data = await s.load();
        if (!data) throw new Error("NO_DATA");
        this.adoptData(data, "ready");
      } catch (err) {
        s.lock();
        throw err;
      }
    },

    /** Adopt externally-provided data (used by auth screens / imports). */
    handleAuthenticated: (data: FinancialData): void => {
      this.adoptData(data, "ready");
    },

    handleLock: (): void => {
      this.deps.storage.lock();
      this.adoptData(null, "unlock");
      this.showToast("Locked. Your vault is encrypted.");
    },

    handleEraseAll: async (): Promise<void> => {
      try {
        await this.deps.storage.wipe();
        this.adoptData(null, "setup");
        this.showToast("All data erased.");
      } catch {
        this.showToast("Could not erase data — try again.");
      }
    },
  };

  // ---- finance: persisted data and all record mutations ----

  readonly finance = {
    addAsset: (a: Asset): Promise<void> =>
      this.commit((d) => ({
        ...d,
        assets: [...d.assets, { ...a, createdAt: a.createdAt || todayISO() }],
      })),

    updateAsset: (a: Asset): Promise<void> =>
      this.commit((d) => ({ ...d, assets: d.assets.map((x) => (x.id === a.id ? a : x)) })),

    deleteAsset: (id: string): Promise<void> =>
      this.commit((d) => ({ ...d, assets: d.assets.filter((x) => x.id !== id) })),

    addExpense: (e: Expense): Promise<void> =>
      this.commit((d) => ({
        ...d,
        expenses: [...d.expenses, { ...e, createdAt: e.createdAt || todayISO() }],
      })),

    updateExpense: (e: Expense): Promise<void> =>
      this.commit((d) => ({ ...d, expenses: d.expenses.map((x) => (x.id === e.id ? e : x)) })),

    deleteExpense: (id: string): Promise<void> =>
      this.commit((d) => ({ ...d, expenses: d.expenses.filter((x) => x.id !== id) })),

    importRecords: async (records: ImportRecord[]): Promise<void> => {
      if (records.length === 0) return;
      await this.commit((d) => {
        const assets = [...d.assets];
        const expenses = [...d.expenses];
        for (const r of records) {
          if (r.type === "asset") assets.push(r.data as Asset);
          else expenses.push(r.data as Expense);
        }
        return { ...d, assets, expenses };
      });
    },

    saveExtract: async (
      fileName: string,
      transactions: ExtractedTransaction[],
      member?: { memberId?: string | null; memberName?: string | null },
    ): Promise<void> => {
      await this.commit((d) => {
        const extract: PdfExtract = {
          id: uid(),
          fileName,
          extractedAt: new Date().toISOString(),
          transactions,
          memberId: member?.memberId ?? null,
          memberName: member?.memberName ?? null,
        };
        return { ...d, extracts: [...d.extracts, extract] };
      });
    },

    /** Decode an exported file and replace all data with it. */
    importData: async (raw: unknown, password: string): Promise<void> => {
      const decoded = await this.deps.decodeExportPayload(raw, password);
      const normalized = normalizeData(decoded as Partial<FinancialData>);
      await this.commit(() => normalized);
    },

    renameMember: async (memberId: string, friendlyName: string): Promise<void> => {
      await this.commit((d) => renameMemberInData(d, memberId, friendlyName));
    },

    mergeMembers: async (
      sourceId: string,
      targetId: string,
      friendlyName?: string,
    ): Promise<void> => {
      await this.commit((d) => mergeMembersInData(d, sourceId, targetId, friendlyName));
    },

    onRename: (name: string): Promise<void> => this.commit((d) => ({ ...d, profile: { name } })),

    onSetOrKey: (key: string | null): Promise<void> => this.commit((d) => ({ ...d, orKey: key })),

    onSetOrModel: (model: string | null): Promise<void> =>
      this.commit((d) => ({ ...d, orModel: model })),

    onSetPrimaryProvider: (provider: "openrouter" | "browser-ai" | null): Promise<void> =>
      this.commit((d) => ({ ...d, primaryProvider: provider })),

    /** Re-encrypt the whole vault with a new password. */
    handleChangePassword: async (oldPw: string, newPw: string): Promise<void> => {
      try {
        await this.deps.storage.changePassword(oldPw, newPw);
        this.showToast("Password changed. Data re-encrypted.");
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        throw new Error(
          msg === "WRONG_PASSWORD" ? "Current password is wrong." : "Password change failed.",
        );
      }
    },
  };

  // ---- sheets: asset / expense / manual-entry bottom sheets ----

  readonly sheets = {
    openAssetSheet: (editing?: Asset): void =>
      this.setState({
        sheets: { ...this._state.sheets, asset: { open: true, editing: editing ?? null } },
      }),

    openExpenseSheet: (editing?: Expense): void =>
      this.setState({
        sheets: { ...this._state.sheets, expense: { open: true, editing: editing ?? null } },
      }),

    closeAssetSheet: (): void =>
      this.setState({
        sheets: { ...this._state.sheets, asset: { open: false, editing: null } },
      }),

    closeExpenseSheet: (): void =>
      this.setState({
        sheets: { ...this._state.sheets, expense: { open: false, editing: null } },
      }),

    openManualEntrySheet: (initial?: ManualEntry): void =>
      this.setState({
        sheets: {
          ...this._state.sheets,
          manualEntry: { open: true, initial: initial ?? null },
        },
      }),

    closeManualEntrySheet: (): void =>
      this.setState({
        sheets: { ...this._state.sheets, manualEntry: { open: false, initial: null } },
      }),

    handleAssetSave: (a: Asset): void => {
      if (this._state.sheets.asset.editing?.id) {
        void this.finance.updateAsset(a).catch(() => {});
        this.showToast("Asset updated.");
      } else {
        void this.finance.addAsset(a).catch(() => {});
        this.showToast("Asset saved.");
      }
    },

    handleExpenseSave: (e: Expense): void => {
      if (this._state.sheets.expense.editing) {
        void this.finance.updateExpense(e).catch(() => {});
        this.showToast("Expense updated.");
      } else {
        void this.finance.addExpense(e).catch(() => {});
        this.showToast("Expense logged.");
      }
    },
  };

  // ---- coach: Kanaku Q&A ----

  readonly coach = {
    /** Ask the configured AI (with offline fallback handled by the caller). */
    ask: (request: CoachRequest): Promise<{ text: string }> => {
      const data = this._state.data;
      if (!data) throw new Error("Coach has no data to answer from.");
      return chatWithFallback(data, request);
    },

    /** Offline knowledge-base answer. */
    localAnswer: (question: string): string => localAnswer(question),
  };

  // ---- importExport: PDF import + encrypted file export ----

  readonly importExport = {
    /**
     * Analyze a PDF statement with AI. Throws when no AI provider is
     * configured or the vault is not ready — the caller shows the message.
     */
    analyzeStatement: (params: {
      file: File;
      password: string;
      onProgress?: (p: ImportProgress) => void;
    }): Promise<AnalyzeResult> => {
      const data = this._state.data;
      if (!data) throw new Error("Unlock your vault first.");
      if (!this._state.aiConfigured) throw new Error("Add an AI key in Settings first.");
      return analyzePDFStatement({
        file: params.file,
        password: params.password,
        data,
        onProgress: params.onProgress,
      });
    },

    /** Build the encrypted export payload for the current data. */
    buildExport: (): Promise<Record<string, unknown>> => {
      const data = this._state.data;
      if (!data) throw new Error("There is no data to export.");
      return this.deps.storage.buildExportPayload(data);
    },
  };

  // ---- settings: OpenRouter key + model flows ----

  readonly settings = {
    DEFAULT_AI_MODEL,
    /** Probe a key with a tiny request; throws when the key fails. */
    testKey: (key: string, model: string): Promise<unknown> =>
      askAI(key, [], "Reply with the single word: ready", model),
    /** List models available to a key. */
    fetchModels: (key: string): Promise<string[]> => fetchAIModels(key),
  };

  // ---- browserAi: Chrome built-in AI (Prompt API) ----

  readonly browserAi = {
    check: (): Promise<BrowserAiAvailability> => checkBrowserAIAvailability(),
    download: (onProgress: (loaded: number) => void): Promise<unknown> =>
      downloadBrowserAIModel(onProgress),
    test: (): Promise<string> => testBrowserAIConfig(),
  };
}

export function createAppController(deps?: ControllerDeps): AppController {
  return new AppController(deps);
}
