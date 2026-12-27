import { LOG_PREFIX } from "./constants";

/** Strip code fences or surrounding prose and parse the JSON array from an AI response. */
export function extractJsonArray(text: string): unknown[] {
  let t = text.trim();
  console.debug(LOG_PREFIX, "raw AI response length", {
    length: t.length,
    preview: t.slice(0, 300),
  });
  t = t
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const start = t.indexOf("[");
  const end = t.lastIndexOf("]");
  if (start === -1 || end === -1 || end <= start) {
    const parsed = JSON.parse(t);
    if (Array.isArray(parsed)) return parsed;
    throw new Error("AI response was not a JSON array");
  }
  const parsed = JSON.parse(t.slice(start, end + 1));
  if (!Array.isArray(parsed)) throw new Error("AI response was not a JSON array");
  return parsed;
}
