import type { ProgressCallback } from "../types";
import { DEFAULT_AI_MODEL } from "../../coach";
import { requestAIResponse } from "./ask";
import { LOG_PREFIX, MAX_TEXT_CHARS } from "./constants";
import { normalizeItems } from "./normalize-items";
import { extractJsonArray } from "./parse-response";
import { buildExtractionPrompt } from "./prompt";
import type { RawExtracted } from "./types";

export type { RawExtracted } from "./types";
export { normalizeCategory } from "./normalize-category";

export async function extractTransactionsWithAI(
  pdfText: string,
  orKey: string,
  fileName: string,
  onProgress?: ProgressCallback,
  model: string = DEFAULT_AI_MODEL,
): Promise<RawExtracted[]> {
  const clipped = pdfText.length > MAX_TEXT_CHARS ? pdfText.slice(0, MAX_TEXT_CHARS) : pdfText;
  console.info(LOG_PREFIX, "start", {
    fileName,
    inputTextLength: pdfText.length,
    clippedLength: clipped.length,
  });

  onProgress?.({
    stage: "ai_extracting",
    message: "Sending statement text to AI for extraction…",
    percent: 60,
    metrics: { textChars: clipped.length },
  });

  const prompt = buildExtractionPrompt(fileName, clipped);
  const response = await requestAIResponse(orKey, prompt, model);

  onProgress?.({
    stage: "ai_extracting",
    message: "AI response received. Parsing transactions…",
    percent: 75,
    metrics: { textChars: clipped.length },
  });

  const items = extractJsonArray(response);
  console.info(LOG_PREFIX, "parsed JSON array", { itemCount: items.length });

  const out = normalizeItems(items);

  onProgress?.({
    stage: "ai_extracting",
    message: `Found ${out.length} valid transaction${out.length === 1 ? "" : "s"} from AI output.`,
    percent: 82,
    metrics: { textChars: clipped.length, extracted: out.length },
  });

  console.info(LOG_PREFIX, "normalized transactions", { in: items.length, out: out.length });
  return out;
}
