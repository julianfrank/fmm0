// src/core/ledger-ai.ts
// Optional AI review for reconciliation discrepancies (deterministic balancing stays canonical).
import { chatWithFallback } from "./ai";
import type { FinancialData, JournalEntry } from "./types";

export async function reviewDiscrepanciesWithAi(
  data: FinancialData,
): Promise<JournalEntry[] | null> {
  const discrepancies = (data.ledger.entries || []).filter(
    (e) => e.source === "reconciliation" && !e.meta?.aiSuggested,
  );
  if (discrepancies.length === 0) return null;
  // Only attempt if AI is configured.
  try {
    const { orKey, primaryProvider } = data as any;
    if (!orKey && primaryProvider !== "browser-ai") return null;
  } catch {
    return null;
  }

  const suggestions: JournalEntry[] = [];
  for (const e of discrepancies.slice(0, 3)) {
    const prompt = `You are a bookkeeping assistant. A monthly ledger discrepancy was auto-balanced.\nMonth: ${e.month}\nMemo: ${e.memo}\nPostings: ${JSON.stringify(e.postings)}\nReply with a short JSON object: {"suggestedAccountType":"income|expense|asset|liability|equity","suggestedMemo":"...","reason":"..."} . No markdown.`;
    try {
      const res = await chatWithFallback(data, { history: [], question: prompt });
      const text = (res.text || "").trim();
      const json = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
      suggestions.push({
        ...e,
        memo: `${e.memo} | AI: ${json.suggestedMemo || json.reason || "reviewed"}`,
        meta: { ...e.meta, aiSuggested: true },
      });
    } catch {
      // offline/failure: leave deterministic reconciliation entry as-is
    }
  }
  return suggestions.length ? suggestions : null;
}
