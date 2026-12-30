import { askAI } from "../../coach";
import { LOG_PREFIX } from "./constants";

/** Send the extraction prompt to the configured AI model, preserving error logging. */
export async function requestAIResponse(
  orKey: string,
  prompt: string,
  model: string,
): Promise<string> {
  try {
    console.info(LOG_PREFIX, "askAI request", { model, promptLength: prompt.length });
    const response = await askAI(orKey, [], prompt, model);
    console.info(LOG_PREFIX, "AI response received", {
      length: response?.length ?? 0,
      preview: response?.slice(0, 300),
    });
    return response;
  } catch (e) {
    console.error(LOG_PREFIX, "askAI failed", {
      model,
      error: e instanceof Error ? e.message : String(e),
    });
    throw e;
  }
}
