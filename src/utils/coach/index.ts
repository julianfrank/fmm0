// src/utils/coach — Coach Kanaku, the in-app Help Bot:
// offline knowledge base + optional OpenRouter answers.

export type { CoachGroup, CoachEntry, ChatTurn } from "./types";
export { COACH_ENTRIES, COACH_SUGGESTIONS, getEntriesByGroup } from "./knowledge";
export { matchEntry, scoreEntry, normalizeQuestion, MIN_MATCH_SCORE } from "./matcher";
export { localAnswer } from "./local-answer";
export { askAI, fetchAIModels, DEFAULT_AI_MODEL } from "./ai";
