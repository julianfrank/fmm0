/** Assistant content can be a plain string or an array of typed parts
 * (text/image/audio/…). Keep only the text parts and join them. */
export function contentToText(content: unknown): string | null {
  if (typeof content === "string") {
    const t = content.trim();
    return t.length > 0 ? t : null;
  }
  if (Array.isArray(content)) {
    const parts: string[] = [];
    for (const part of content) {
      if (
        part !== null &&
        typeof part === "object" &&
        (part as { type?: unknown }).type === "text"
      ) {
        const text = (part as { text?: unknown }).text;
        if (typeof text === "string") parts.push(text);
      }
    }
    const t = parts.join("").trim();
    return t.length > 0 ? t : null;
  }
  return null;
}
