import type { CoachEntry, CoachGroup } from "../types";
import { APP_HELP_ENTRIES } from "./app";
import { MONEY_JARGON_ENTRIES } from "./money";
import { HABIT_ENTRIES } from "./habits";

// Register new knowledge groups here to make their entries available to Coach Kanaku.
export const COACH_ENTRIES: CoachEntry[] = [
  ...APP_HELP_ENTRIES,
  ...MONEY_JARGON_ENTRIES,
  ...HABIT_ENTRIES,
];

export function getEntriesByGroup(group: CoachGroup): CoachEntry[] {
  return COACH_ENTRIES.filter((entry) => entry.group === group);
}

export const COACH_SUGGESTIONS: string[] = [
  "What is net worth?",
  "How do I add an asset?",
  "Explain compound interest",
  "How do I keep my data safe?",
  "How should I budget my allowance?",
];
