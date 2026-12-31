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
  };
}
