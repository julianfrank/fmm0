# AI transaction extraction (`src/utils/pdf/ai-extract/`)

`src/utils/pdf/ai-extract.ts` is a two-line barrel re-exporting `extractTransactionsWithAI`, `normalizeCategory`, and `RawExtracted`, so `src/utils/pdf/index.ts` keeps importing `./ai-extract` unchanged.

| File                    | Responsibility                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------ |
| `constants.ts`          | `LOG_PREFIX`, `MAX_TEXT_CHARS` (12000), allowed categories and category aliases                  |
| `types.ts`              | `RawExtracted` (extracted transaction plus optional normalized category)                         |
| `normalize-category.ts` | Maps freeform AI category strings onto `ExpenseCategory`                                         |
| `normalize-fields.ts`   | Date, amount, and string normalization (`normalizeDate`, `normalizeAmount`, `cleanString`)       |
| `parse-response.ts`     | `extractJsonArray`: strips fences/surrounding prose and parses the JSON array                    |
| `prompt.ts`             | `buildExtractionPrompt`: the extraction instructions and statement text                          |
| `ask.ts`                | `requestAIResponse`: calls `askAI` with the same error logging                                   |
| `normalize-items.ts`    | `normalizeItems`: filters invalid items and builds `RawExtracted[]`                              |
| `index.ts`              | `extractTransactionsWithAI` orchestrator: clip → progress 60 → ask → 75 → parse → normalize → 82 |

## Extending extraction

- **Change model behavior:** edit `prompt.ts` only; the prompt is isolated from transport and normalization.
- **Add category aliases:** add entries to `CATEGORY_ALIASES` in `constants.ts`.
- **Tune parsing/normalization:** `parse-response.ts`, `normalize-fields.ts`, and `normalize-items.ts` are pure and easy to unit test without calling an AI service.
