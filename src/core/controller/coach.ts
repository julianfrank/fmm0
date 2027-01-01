import { chatWithFallback } from "../ai";
import { localAnswer } from "../coach";
import type { CoachRequest } from "./types";
import type { ControllerStore } from "./store";

export function createCoachActions(
  store: ControllerStore,
  agent?: {
    chat(input: { question: string; history?: any[] }): Promise<{ text: string; toolCalls: any[] }>;
  },
) {
  return {
    /** Ask the configured AI (tool-loop when available, with fallback). */
    ask(
      request: CoachRequest,
    ): Promise<{ text: string; provider?: string; model?: string; wasFallback?: boolean }> {
      const data = store.getData();
      if (!data) throw new Error("Coach has no data to answer from.");
      return (async () => {
        if (agent) {
          try {
            const r = await agent.chat({
              question: request.question,
              history: request.history as any[],
            });
            return {
              text: r.text,
              provider: "browser-ai" as any,
              model: "tool-loop",
              wasFallback: false,
            };
          } catch (e) {
            // fall back to normal chat if tool-loop fails (e.g. no provider)
            console.warn("[coach] tool-loop failed, falling back", e);
          }
        }
        return chatWithFallback(data, request);
      })();
    },

    /** Offline knowledge-base answer. */
    localAnswer(question: string): string {
      return localAnswer(question);
    },
  };
}
