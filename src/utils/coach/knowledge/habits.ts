import type { CoachEntry } from "../types";

// ------------------------- Habits -------------------------
export const HABIT_ENTRIES: CoachEntry[] = [
  {
    id: "how-much-save",
    title: "How much should I save?",
    keywords: ["how much should i save", "how much to save", "saving goal", "saving target"],
    group: "habit",
    answer:
      "Start with a small, steady percentage rather than a big scary number. Even 10% of whatever you receive is a real start.\n\nPick one goal (a phone, a trip, an emergency stash), set a target, and split it over the weeks you have. Small and regular beats big and rarely.",
  },
  {
    id: "first-paycheck",
    title: "Your first paycheck",
    keywords: ["first paycheck", "first job", "first pay", "started working"],
    group: "habit",
    answer:
      "Nice! A simple first-paycheck routine:\n\n• Check the take-home amount (after tax).\n• Move a set slice to savings the same day.\n• Plan the rest for the week.\n• Tap Add expense here whenever you spend it.",
  },
  {
    id: "tracking",
    title: "Why track spending?",
    keywords: ["why track", "track my money", "tracking money", "does tracking help"],
    group: "habit",
    answer:
      'Because it turns "where did my money go?" into a clear list.\n\nMost people are surprised by one small category — snacks, rides, subscriptions. Log for two weeks and you will see your own pattern. No guessing, no shame.',
  },
  {
    id: "money-mistakes",
    title: "Bounced back from a bad month",
    keywords: [
      "money mistakes",
      "mistake",
      "overspent",
      "budget failed",
      "bad month",
      "spent too much",
    ],
    group: "habit",
    answer:
      "A bad month is information, not failure — everyone has them.\n\n• Look at the biggest items and pick one repeatable fix.\n• Reset a small goal for next month.\n• Keep logging, even when it is not pretty.\n\nOne month never decides your money story.",
  },
];
