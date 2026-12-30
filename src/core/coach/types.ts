// Shared types for the Coach Kanaku package.

export type CoachGroup = "app" | "money" | "habit";

export interface CoachEntry {
  id: string;
  title: string;
  keywords: string[];
  answer: string;
  group: CoachGroup;
}

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}
