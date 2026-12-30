import { AI_LOG, AI_TIMEOUT_MS, createAIClient } from "./client";
import { describeAIError } from "./errors";

// List text-chat models accessible with the given key, ordered cheapest first.
// Used in Settings so users can pick another model before testing their key.
export async function fetchAIModels(key: string): Promise<string[]> {
  console.info(AI_LOG, "models.list start");
  let page;
  try {
    const openRouter = createAIClient(key);
    // models.list returns a PageIterator; the object itself is the first page.
    page = await openRouter.models.list(
      {
        limit: 500,
        sort: "pricing-low-to-high",
        outputModalities: "text",
        endpoints: "/api/v1/chat/completions",
      },
      { timeoutMs: AI_TIMEOUT_MS },
    );
  } catch (err) {
    const described = describeAIError(err);
    console.error(AI_LOG, "models.list failed", {
      errName: err instanceof Error ? err.name : typeof err,
      errMessage: err instanceof Error ? err.message : String(err),
      described,
    });
    throw new Error(described);
  }
  const models = page.result?.data ?? [];
  console.info(AI_LOG, "models.list done", {
    pageModelCount: models.length,
    totalCount: page.result?.totalCount ?? null,
    hasNextPage: page.result?.links?.next != null,
  });
  const ids = models
    .map((m) => m.id)
    .filter((id): id is string => typeof id === "string" && id.length > 0);
  return ids.slice(0, 200);
}
