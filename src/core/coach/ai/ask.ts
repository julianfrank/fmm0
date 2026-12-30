import type { ChatTurn } from "../types";
import { AI_LOG, AI_TIMEOUT_MS, createAIClient, DEFAULT_AI_MODEL } from "./client";
import { contentToText } from "./content";
import { describeAIError } from "./errors";
import { SYSTEM_PROMPT } from "./prompt";

export async function askAI(
  key: string,
  history: ChatTurn[],
  question: string,
  model: string = DEFAULT_AI_MODEL,
): Promise<string> {
  console.info(AI_LOG, "chat.send start", {
    model,
    historyTurns: history.length,
    questionLength: question.length,
    keyPreview: `${key.slice(0, 7)}…${key.slice(-4)}`,
  });
  let res;
  try {
    const openRouter = createAIClient(key);
    res = await openRouter.chat.send(
      {
        appTitle: "Family Money Manager",
        chatRequest: {
          model,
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
        },
      },
      { timeoutMs: AI_TIMEOUT_MS },
    );
  } catch (err) {
    const described = describeAIError(err);
    console.error(AI_LOG, "chat.send failed", {
      model,
      errName: err instanceof Error ? err.name : typeof err,
      errMessage: err instanceof Error ? err.message : String(err),
      described,
    });
    throw new Error(described);
  }

  const choice = res.choices?.[0];
  const message = choice?.message;
  const text = contentToText(message?.content);

  if (!text) {
    // Full dump so "AI returned no text" is diagnosable straight from the console.
    console.error(AI_LOG, "empty AI content", {
      model,
      servedModel: message?.model ?? null,
      choiceCount: res.choices?.length ?? 0,
      finishReason: choice?.finishReason ?? null,
      messageKeys: message ? Object.keys(message) : [],
      contentIsArray: Array.isArray(message?.content),
      contentPreview: typeof message?.content === "string" ? message.content.slice(0, 200) : null,
      reasoning: message?.reasoning ?? null,
      refusal: message?.refusal ?? null,
      usage: res.usage ?? null,
      choices: res.choices,
    });
    throw new Error("AI returned no text");
  }

  console.info(AI_LOG, "chat.send done", {
    model,
    servedModel: message?.model ?? null,
    finishReason: choice?.finishReason ?? null,
    textLength: text.length,
    preview: text.slice(0, 200),
  });
  return text;
}
