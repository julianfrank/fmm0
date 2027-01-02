import { getActiveProvider, isAnyProviderConfigured } from "../ai";
import { getAiVerification } from "../ai/verification";
import { ensureMembersFromData } from "../members";
import { currentStatement, recomputeHistory } from "../networth";
import { ensureLedgerBalanced } from "../ledger";
import { reviewDiscrepanciesWithAi } from "../ledger-ai";
import type { FinancialData } from "../types";
import {
  EMPTY_SHEETS,
  type AppSnapshot,
  type ControllerDeps,
  type Listener,
  type Screen,
} from "./types";

type DerivedSnapshot = Pick<
  AppSnapshot,
  "statement" | "history" | "aiConfigured" | "activeProvider" | "aiVerification"
>;

/** Observable app state + persistence. Internal seam used by action modules. */
export class ControllerStore {
  readonly deps: ControllerDeps;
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
    activeProvider: null,
    aiVerification: { openrouterVerified: false, browserAiVerified: false },
    toast: null,
    sheets: EMPTY_SHEETS,
  };

  constructor(deps: ControllerDeps) {
    this.deps = deps;
  }

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): AppSnapshot => this._state;

  getData(): FinancialData | null {
    return this._state.data;
  }

  setState(patch: Partial<AppSnapshot>): void {
    this._state = { ...this._state, ...patch };
    for (const listener of this.listeners) listener();
  }

  async init(): Promise<void> {
    try {
      const exists = await this.deps.storage.exists();
      this.setState({ screen: exists ? "unlock" : "setup" });
    } catch {
      this.setState({ screen: "setup" });
    }
  }

  /** Adopt loaded/committed data: mirror it, derive, and move the screen. */
  adoptData(data: FinancialData | null, screen: Screen): void {
    this.dataRef = data;
    this.setState({ data, screen, ...this.derive(data) });
  }

  /**
   * Apply an updater to current data: normalize members, recompute history once,
   * update snapshot, and persist through a serialized save queue.
   */
  async commit(updater: (d: FinancialData) => FinancialData): Promise<void> {
    const current = this.dataRef;
    if (!current) return;

    let next = updater(current);
    next = { ...next, ledger: ensureLedgerBalanced(next.ledger) };
    next = ensureMembersFromData(next);
    const history = recomputeHistory(next);
    next.networthHistory = history;

    this.dataRef = next;
    this.setState({
      data: next,
      history,
      statement: currentStatement(next),
      aiConfigured: isAnyProviderConfigured(next),
      activeProvider: getActiveProvider(next),
      aiVerification: getAiVerification(next),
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
    void this.reviewDiscrepancies(next);
  }

  private async reviewDiscrepancies(data: FinancialData): Promise<void> {
    try {
      const updates = await reviewDiscrepanciesWithAi(data);
      if (!updates || updates.length === 0) return;
      const current = this.dataRef;
      if (!current) return;
      const byId = new Map(updates.map((u) => [u.id, u]));
      const merged = {
        ...current,
        ledger: {
          ...current.ledger,
          entries: current.ledger.entries.map((e) => byId.get(e.id) ?? e),
        },
      };
      this.dataRef = merged;
      this.setState({ data: merged });
      await this.deps.storage.save(merged);
    } catch {
      // Optional AI review; deterministic balancing already applied.
    }
  }

  /** Recompute derived fields (e.g. after AI verification changes in localStorage). */
  refreshDerived(): void {
    this.setState(this.derive(this.dataRef));
  }

  showToast = (message: string): void => {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.setState({ toast: message });
    this.toastTimer = setTimeout(() => {
      this.toastTimer = null;
      this.setState({ toast: null });
    }, 2400);
  };

  private derive(data: FinancialData | null): DerivedSnapshot {
    const aiVerification = getAiVerification(data);
    if (!data) {
      return {
        statement: null,
        history: [],
        aiConfigured: false,
        activeProvider: null,
        aiVerification,
      };
    }
    return {
      statement: currentStatement(data),
      history: recomputeHistory(data),
      aiConfigured: isAnyProviderConfigured(data),
      activeProvider: getActiveProvider(data),
      aiVerification,
    };
  }
}
