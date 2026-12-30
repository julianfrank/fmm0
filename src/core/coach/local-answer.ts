import type { CoachEntry } from "./types";
import { COACH_SUGGESTIONS } from "./knowledge";
import { matchEntry } from "./matcher";

const GREETING_RE = /^(hi|hey|hello|yo|hiya|sup|hi there|good (morning|afternoon|evening))\b/i;
const THANKS_RE = /(thanks|thank you|thx|cheers)\b/i;

const FALLBACK_ANSWER =
  "I don't have a note on that one yet. Try one of these:\n\n" +
  COACH_SUGGESTIONS.slice(0, 4)
    .map((s) => `• ${s}`)
    .join("\n") +
  "\n\nTip: add an OpenRouter key in Settings to unlock AI answers for any question.";

/** Offline answer: greetings, thanks, knowledge-base match, or fallback. */
export function localAnswer(question: string, entries?: readonly CoachEntry[]): string {
  const t = question.trim();
  if (!t) return "Ask me anything about the app or a money word — I am listening!";
  if (GREETING_RE.test(t)) {
    return "Hey! I'm Coach Kanaku, your money coach. Ask me how the app works or what any money word means — like net worth, budget or compound interest.";
  }
  if (THANKS_RE.test(t)) {
    return "Anytime! Come back whenever a money word shows up that you want decoded.";
  }
  const entry = matchEntry(t, entries);
  if (entry) return entry.answer;
  return FALLBACK_ANSWER;
}
