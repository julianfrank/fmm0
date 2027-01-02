import { createBrowserAiActions } from "./browser-ai";
import { createCoachActions } from "./coach";
import { createFinanceActions } from "./finance";
import { createImportExportActions } from "./import-export";
import { createSessionActions } from "./session";
import { createSettingsActions } from "./settings";
import { createSheetsActions } from "./sheets";
import { createWebMcpActions } from "./webmcp";
import { createAgentActions } from "./agent";
import { ControllerStore } from "./store";
import { defaultDeps, type ControllerDeps } from "./types";

export type {
  AiProvider,
  AiVerificationStatus,
  AnalyzeResult,
  AppSnapshot,
  BrowserAiAvailability,
  CoachRequest,
  ControllerDeps,
  ControllerStorage,
  ExtractedTransaction,
  ImportPreviewItem,
  ImportProgress,
  ImportRecord,
  ManualEntry,
  MonthlyStatement,
  Screen,
  SheetState,
  SheetsState,
} from "./types";
export {
  COACH_SUGGESTIONS,
  DEFAULT_AI_MODEL,
  PROVIDER_LABELS,
  PROVIDER_SHORT_LABELS,
  PROVIDER_EMOJI,
} from "./types";
export { computeMoneyFlow, resolvePeriod, clampN } from "../money-flow";
export { deriveAssets, deriveExpenses } from "../ledger-views";
export type {
  FlowBucket,
  FlowGoal,
  FlowPeriod,
  FlowPeriodKind,
  MemberAmount,
  MoneyFlow,
} from "../money-flow";

export class AppController {
  private readonly store: ControllerStore;

  readonly session: ReturnType<typeof createSessionActions>;
  readonly finance: ReturnType<typeof createFinanceActions>;
  readonly sheets: ReturnType<typeof createSheetsActions>;
  readonly coach: ReturnType<typeof createCoachActions>;
  readonly importExport: ReturnType<typeof createImportExportActions>;
  readonly settings: ReturnType<typeof createSettingsActions>;
  readonly browserAi: ReturnType<typeof createBrowserAiActions>;
  readonly webmcp: ReturnType<typeof createWebMcpActions>;
  readonly agent: ReturnType<typeof createAgentActions>;

  constructor(deps: ControllerDeps = defaultDeps()) {
    this.store = new ControllerStore(deps);

    this.finance = createFinanceActions(this.store);
    this.session = createSessionActions(this.store);
    this.sheets = createSheetsActions(this.store, this.finance);
    this.importExport = createImportExportActions(this.store);
    this.settings = createSettingsActions();
    this.browserAi = createBrowserAiActions(this.store);
    // coach/webmcp/agent wired together for tool-loop
    this.webmcp = createWebMcpActions(
      this.store,
      this.finance,
      {
        ask: async (req: any) => {
          const { chatWithFallback } = await import("../ai");
          return chatWithFallback(this.store.getData() as any, req);
        },
      } as any,
      this.session,
    );
    this.agent = createAgentActions(this.store, this.webmcp);
    this.coach = createCoachActions(this.store, this.agent);

    void this.store.init();
  }

  // External seam: subscription + immutable snapshot (useSyncExternalStore).
  subscribe = (listener: () => void): (() => void) => this.store.subscribe(listener);
  getSnapshot = () => this.store.getSnapshot();
  showToast = (message: string): void => this.store.showToast(message);
}

export function createAppController(deps?: ControllerDeps): AppController {
  return new AppController(deps);
}
