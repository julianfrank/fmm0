// src/utils/kanaku-brain/brain.ts
// Kanaku Brain facade: re-exports all modular sub-modules so existing
// imports continue to work while the underlying concerns are separated.
// Modules:
//   - synonyms.ts    : FIELD_SYNONYMS + field lookup helpers
//   - classifiers.ts : INCOME/EXPENSE/ASSET_KEYWORDS + classifyDescription
//   - normalizers.ts : NORMALIZATION_RULES + normalizeAmount/Date/Account
//   - examples.ts    : FEW_SHOT_EXAMPLES + example lookup helpers
//   - prompt-builder.ts : buildExtractionPrompt + section builders

export type { StatementSchema, StatementTransaction } from "./schema";
export { STATEMENT_FIELDS, TRANSACTION_FIELDS } from "./schema";

// --- synonyms ---
export {
  FIELD_SYNONYMS,
  FIELD_NAMES,
  getSynonymsForField,
  findFieldBySynonym,
  isSynonymFor,
  TRANSACTION_FIELD_NAMES,
} from "./synonyms";

// --- classifiers ---
export {
  OTHER_CATEGORY,
  INCOME_KEYWORDS,
  EXPENSE_KEYWORDS,
  ASSET_KEYWORDS,
  KEYWORD_LISTS,
  classifyDescription,
  getKeywordsForCategory,
  buildClassificationSection,
} from "./classifiers";

// --- normalizers ---
export {
  NORMALIZATION_RULES,
  type NormalizeAmountResult,
  type NormalizeDateResult,
  normalizeAmount,
  normalizeDate,
  normalizeAccountNumber,
  normalizers,
  buildNormalizationSection,
} from "./normalizers";

// --- examples ---
export {
  type FewShotExample,
  FEW_SHOT_EXAMPLES,
  EXAMPLE_COUNT,
  findExamplesByKeyword,
  findExamplesByCategory,
  buildFewShotSection,
} from "./examples";

// --- prompt builder ---
export { buildSynonymsSection, buildExtractionPrompt } from "./prompt-builder";
