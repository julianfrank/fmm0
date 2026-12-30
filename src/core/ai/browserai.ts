// src/utils/ai/browserai.ts
// Chrome's built-in Prompt API ("Chrome AI") route: availability check,
// model download with progress, chat, and a smoke test. No API key needed.
// Docs: https://developer.chrome.com/docs/ai/prompt-api
import type { ChatTurn } from "../coach/types";
import type { ProviderConfig } from "./types";
import { SYSTEM_PROMPT } from "../coach/ai/prompt";

export type BrowserAIAvailability = "readily" | "downloadable" | "downloading" | "unavailable";

/** Same options must be passed to availability() and create()/prompt(). */
const SESSION_OPTIONS = {
  expectedInputs: [{ type: "text", languages: ["en"] }],
  expectedOutputs: [{ type: "text", languages: ["en"] }],
} as const;

const SMOKE_TEST_PROMPT = "Reply with the single word: ready";
const AI_LOG = "[browser-ai]";

function languageModel(): any {
  const lm = (globalThis as any).LanguageModel;
  return typeof lm === "undefined" ? null : lm;
}

/** "readily" | "downloadable" | "downloading" | "unavailable". */
export async function checkBrowserAIAvailability(): Promise<BrowserAIAvailability> {
  const lm = languageModel();
  if (!lm) return "unavailable";
  const raw = await lm.availability({ ...SESSION_OPTIONS });
  if (raw === "available" || raw === "readily") return "readily";
  if (raw === "downloadable") return "downloadable";
  if (raw === "downloading") return "downloading";
  return "unavailable";
}

async function createSession(extra: Record<string, unknown> = {}): Promise<any> {
  const lm = languageModel();
  if (!lm)
    throw new Error("Chrome AI is not available in this browser. It needs Chrome 148+ on desktop.");
  return await lm.create({ ...SESSION_OPTIONS, ...extra });
}

/**
 * Trigger the model download and wait for it to complete.
 * `onProgress` receives 0..1. Resolves once the model answers a smoke prompt.
 */
export async function downloadBrowserAIModel(
  onProgress: (fraction: number) => void,
): Promise<void> {
  const controller = new AbortController();
  const session = await createSession({
    signal: controller.signal,
    monitor: (m: any) => {
      m.addEventListener("downloadprogress", (e: any) => {
        onProgress(e.loaded);
      });
    },
  });
  try {
    // create() resolves once the model is ready; confirm with a tiny prompt.
    await session.prompt(SMOKE_TEST_PROMPT);
  } finally {
    session.destroy();
  }
}

/** Prompt the local model with the system prompt, recent history, and the question. */
export async function askBrowserAI(
  config: ProviderConfig,
  history: ChatTurn[],
  question: string,
): Promise<string> {
  const availability = await checkBrowserAIAvailability();
  if (availability !== "readily") {
    throw new Error(
      `Chrome AI model is not ready (status: ${availability}). Download it in Settings first.`,
    );
  }
  console.info(AI_LOG, "prompt start", {
    provider: config.provider,
    historyTurns: history.length,
    questionLength: question.length,
  });

  const session = await createSession({
    initialPrompts: [
      { role: "system", content: SYSTEM_PROMPT },
      ...history.slice(-8).map((turn) => ({
        role: turn.role,
        content: turn.content,
      })),
    ],
  });
  try {
    const result = await session.prompt(question);
    const text =
      typeof result === "string"
        ? result
        : // prompt() with a messages array resolves to the last response message.
          Array.isArray(result) &&
            result.length > 0 &&
            typeof result[result.length - 1]?.content === "string"
          ? result[result.length - 1].content
          : "";
    if (!text) throw new Error("Chrome AI returned no text");
    console.info(AI_LOG, "prompt done", { textLength: text.length, preview: text.slice(0, 200) });
    return text;
  } catch (err) {
    if (err instanceof Error && err.message === "Chrome AI returned no text") throw err;
    const described = describeBrowserAIError(err);
    console.error(AI_LOG, "prompt failed", {
      errName: err instanceof Error ? err.name : typeof err,
      errMessage: err instanceof Error ? err.message : String(err),
    });
    throw new Error(described);
  } finally {
    session.destroy();
  }
}

/** One-shot smoke test used by the Settings card. Returns the model's reply. */
export async function testBrowserAIConfig(): Promise<string> {
  const availability = await checkBrowserAIAvailability();
  if (availability !== "readily") {
    throw new Error(
      `Chrome AI model is not ready (status: ${availability}). Download it in Settings first.`,
    );
  }
  const session = await createSession();
  try {
    const result = await session.prompt(SMOKE_TEST_PROMPT);
    const text = typeof result === "string" ? result : "";
    if (!text) throw new Error("Chrome AI returned no text");
    return text;
  } finally {
    session.destroy();
  }
}

/** Map raw Prompt API failures onto the same stable shapes the app pattern-matches. */
export function describeBrowserAIError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  const name = err instanceof Error ? err.name : "";
  if (name === "QuotaExceededError" || /quota/i.test(raw)) {
    return `Chrome AI request too large: ${raw}`;
  }
  if (name === "AbortError" || /abort/i.test(raw)) return `Chrome AI request timed out: ${raw}`;
  if (name === "NotAllowedError" || /permission|not allowed/i.test(raw)) {
    return `Chrome AI is not allowed here: ${raw}`;
  }
  if (name === "NotSupportedError" || /not supported/i.test(raw)) {
    return `Chrome AI is unavailable: ${raw}`;
  }
  return `Chrome AI request failed: ${raw}`;
}
