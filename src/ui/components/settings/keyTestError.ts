/** Turn an OpenRouter key-test or model-list failure into a friendly, stable message. */
export function keyTestError(msg: string): string {
  const low = msg.toLowerCase();
  if (msg.includes("(401)")) return "Key rejected (401). Double-check the key and try again.";
  if (msg.includes("(402)")) return "Key has no credits (402). Add credits on openrouter.ai.";
  if (msg.includes("(429)")) return "Rate limited (429). Wait a moment and test again.";
  if (low.includes("abort") || low.includes("timed out") || low.includes("timeout"))
    return "Test timed out. Check your internet connection.";
  if (low.includes("failed to fetch") || low.includes("could not reach"))
    return "Could not reach OpenRouter. Check your internet connection.";
  return msg || "Key test failed.";
}
