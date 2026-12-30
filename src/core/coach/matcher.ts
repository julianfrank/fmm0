import type { CoachEntry } from "./types";
import { COACH_ENTRIES } from "./knowledge";

const STOPWORDS = new Set([
  "the",
  "a",
  "an",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
  "what",
  "how",
  "do",
  "does",
  "did",
  "i",
  "my",
  "me",
  "to",
  "of",
  "in",
  "on",
  "for",
  "and",
  "or",
  "can",
  "you",
  "with",
  "about",
  "it",
  "this",
  "that",
  "should",
  "why",
  "when",
  "which",
  "if",
  "get",
  "have",
  "has",
  "will",
  "got",
  "at",
  "by",
  "from",
  "as",
  "am",
  "not",
  "no",
  "so",
  "too",
  "please",
  "tell",
  "explain",
  "meaning",
  "means",
  "much",
  "many",
]);

export const MIN_MATCH_SCORE = 3;

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Lowercase, strip punctuation, and pad with spaces so whole-word checks work. */
export function normalizeQuestion(question: string): string {
  return ` ${question
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()} `;
}

/** Score one entry against an already-normalized question (phrase=6, word=3, title token=1). */
export function scoreEntry(entry: CoachEntry, normalizedQuestion: string): number {
  let score = 0;
  for (const kw of entry.keywords) {
    const re = new RegExp(`(^|\\s)${escapeRegExp(kw)}(?=\\s|$)`);
    if (re.test(normalizedQuestion)) score += kw.includes(" ") ? 6 : 3;
  }
  for (const tok of entry.title.toLowerCase().split(/[^a-z']+/)) {
    if (tok.length > 2 && !STOPWORDS.has(tok) && normalizedQuestion.includes(` ${tok} `))
      score += 1;
  }
  return score;
}

/** Return the highest-scoring entry, or null when nothing reaches MIN_MATCH_SCORE. */
export function matchEntry(
  question: string,
  entries: readonly CoachEntry[] = COACH_ENTRIES,
): CoachEntry | null {
  const q = normalizeQuestion(question);
  let best: { entry: CoachEntry; score: number } | null = null;

  for (const entry of entries) {
    const score = scoreEntry(entry, q);
    if (score > 0 && (best === null || score > best.score)) best = { entry, score };
  }

  return best && best.score >= MIN_MATCH_SCORE ? best.entry : null;
}
