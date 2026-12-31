import {
  checkBrowserAIAvailability,
  downloadBrowserAIModel,
  testBrowserAIConfig,
} from "../ai/browserai";
import type { BrowserAiAvailability } from "./types";

export function createBrowserAiActions() {
  return {
    check(): Promise<BrowserAiAvailability> {
      return checkBrowserAIAvailability();
    },

    download(onProgress: (loaded: number) => void): Promise<unknown> {
      return downloadBrowserAIModel(onProgress);
    },

    test(): Promise<string> {
      return testBrowserAIConfig();
    },
  };
}
