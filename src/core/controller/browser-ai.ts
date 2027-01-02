import {
  checkBrowserAIAvailability,
  downloadBrowserAIModel,
  testBrowserAIConfig,
} from "../ai/browserai";
import { markBrowserAiVerified } from "../ai/verification";
import type { BrowserAiAvailability } from "./types";
import type { ControllerStore } from "./store";

export function createBrowserAiActions(store: ControllerStore) {
  return {
    check(): Promise<BrowserAiAvailability> {
      return checkBrowserAIAvailability();
    },

    download(onProgress: (loaded: number) => void): Promise<unknown> {
      return downloadBrowserAIModel(onProgress);
    },

    async test(): Promise<string> {
      const result = await testBrowserAIConfig();
      markBrowserAiVerified();
      store.refreshDerived();
      return result;
    },

    /**
     * Record that Browser AI is ready/working (e.g. pre-login gate confirmed readiness).
     * Keeps verification in sync without requiring a separate Settings test.
     */
    markVerified(): void {
      markBrowserAiVerified();
      store.refreshDerived();
    },
  };
}
