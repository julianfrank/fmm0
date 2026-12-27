/** Turn any SDK/HTTP failure into one stable, pattern-matchable message:
 * "AI request failed (401): …", "AI request timed out: …",
 * "Could not reach OpenRouter: …". Settings' key test and the PDF import
 * pipeline both key off these shapes. */
export function describeAIError(err: unknown): string {
  const anyErr = err as { statusCode?: unknown; body?: unknown; name?: unknown } | null;
  const status = anyErr && typeof anyErr.statusCode === "number" ? anyErr.statusCode : null;
  const name = anyErr?.name ?? "";
  let raw = err instanceof Error ? err.message : String(err);
  if (typeof anyErr?.body === "string" && anyErr.body.length > 0) {
    // OpenRouter error bodies look like {"error":{"code":…,"message":…}}.
    try {
      const parsed = JSON.parse(anyErr.body) as { error?: { message?: string } };
      if (parsed?.error?.message) raw = parsed.error.message;
    } catch {
      /* body was not JSON - keep the raw message */
    }
  }
  if (status !== null) return `AI request failed (${status}): ${raw}`;
  if (
    name === "RequestTimeoutError" ||
    name === "RequestAbortedError" ||
    /abort|timed? ?out/i.test(raw)
  )
    return `AI request timed out: ${raw}`;
  if (name === "ConnectionError" || /failed to fetch|network|load failed/i.test(raw))
    return `Could not reach OpenRouter: ${raw}`;
  return `AI request failed: ${raw}`;
}
