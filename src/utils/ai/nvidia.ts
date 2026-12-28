import type { ChatTurn } from "../coach/types";
import { AI_TIMEOUT_MS } from "../coach/ai/client";
import { SYSTEM_PROMPT } from "../coach/ai/prompt";
import { contentToText } from "../coach/ai/content";
import type { ProviderConfig } from "./types";

/** Nvidia.build is OpenAI-compatible: one POST endpoint, Bearer auth. */
const NVIDIA_CHAT_URL = "https://integrate.api.nvidia.com/v1/chat/completions";

/** Call Nvidia.build with the same message shape as the OpenRouter route. */
export async function askNvidia(
  config: ProviderConfig,
  history: ChatTurn[],
  question: string,
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);
  try {
    const response = await fetch(NVIDIA_CHAT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          ...history
            .slice(-8)
            .map((turn) =>
              turn.role === "user"
                ? { role: "user" as const, content: turn.content }
                : { role: "assistant" as const, content: turn.content },
            ),
          { role: "user", content: question },
        ],
        stream: false,
      }),
      signal: controller.signal,
    });

    const raw = await response.text();
    if (!response.ok) {
      throw new Error(`AI request failed (${response.status}): ${raw.slice(0, 300)}`);
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new Error("Nvidia returned a non-JSON response.");
    }
    const content = (parsed as { choices?: Array<{ message?: { content?: unknown } }> })
      .choices?.[0]?.message?.content;
    const text = contentToText(content);
    if (!text) throw new Error("AI returned no text");
    return text;
  } catch (err) {
    if (controller.signal.aborted) throw new Error("AI request timed out.");
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
