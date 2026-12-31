import { chatWithFallback } from "../ai";
import { localAnswer } from "../coach";
import type { CoachRequest } from "./types";
import type { ControllerStore } from "./store";

export function createCoachActions(store: ControllerStore) {
  return {
    /** Ask the configured AI (with offline fallback handled by the caller). */
    ask(request: CoachRequest): Promise<{ text: string }> {
      const data = store.getData();
      if (!data) throw new Error("Coach has no data to answer from.");
      return chatWithFallback(data, request);
    },

    /** Offline knowledge-base answer. */
    localAnswer(question: string): string {
      return localAnswer(question);
    },
  };
}
