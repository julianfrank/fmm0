# Coach Kanaku coach (`src/utils/coach/`)

Coach Kanaku is the in-app Help Bot: an offline knowledge base plus optional OpenRouter answers. `index.ts` is the public barrel — callers import from `../utils/coach` (or `../coach` inside `utils/`), never from internal files.

## Layout

| File                  | Responsibility                                                                                  |
| --------------------- | ----------------------------------------------------------------------------------------------- |
| `types.ts`            | `CoachGroup`, `CoachEntry`, `ChatTurn`                                                          |
| `knowledge/app.ts`    | App how-to entries                                                                              |
| `knowledge/money.ts`  | Money jargon entries                                                                            |
| `knowledge/habits.ts` | Saving and spending habit entries                                                               |
| `knowledge/index.ts`  | Registers groups into `COACH_ENTRIES`, defines `COACH_SUGGESTIONS`, exports `getEntriesByGroup` |
| `matcher.ts`          | Normalization, scoring, `matchEntry`                                                            |
| `local-answer.ts`     | Greetings, thanks, knowledge match, fallback                                                    |
| `ai/client.ts`        | SDK client factory, log prefix, timeout, default model                                          |
| `ai/prompt.ts`        | System prompt describing the app to the AI                                                      |
| `ai/content.ts`       | Extracts text from assistant message content                                                    |
| `ai/errors.ts`        | Normalizes SDK/HTTP failures into stable messages                                               |
| `ai/ask.ts`           | `askAI` chat completion                                                                         |
| `ai/models.ts`        | `fetchAIModels` for the Settings model picker                                                   |

## Extending Coach Kanaku

- **Add a knowledge answer:** append a `CoachEntry` to the relevant `knowledge/<group>.ts` file. Add keywords (whole words score 3, phrases 6, title tokens 1; `MIN_MATCH_SCORE` is 3).
- **Add a new group:** create `knowledge/<group>.ts` and spread its array into `COACH_ENTRIES` in `knowledge/index.ts`.
- **Change suggestion chips:** update `COACH_SUGGESTIONS`; the offline fallback uses the first four automatically.
- **Debug matching:** import `normalizeQuestion`, `scoreEntry`, and `matchEntry` directly (all accept an optional entries array for isolated testing).
- **Change AI transport or timeout:** `ai/client.ts` is the single place constructing `OpenRouter`; `ai/errors.ts` defines the error message shapes that Settings and the PDF importer rely on.
