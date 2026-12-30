// src/utils/kanaku-brain/index.ts
export type { StatementSchema, StatementTransaction } from "./schema";
export { STATEMENT_FIELDS, TRANSACTION_FIELDS } from "./schema";
export {
  FIELD_SYNONYMS,
  INCOME_KEYWORDS,
  EXPENSE_KEYWORDS,
  ASSET_KEYWORDS,
  NORMALIZATION_RULES,
  FEW_SHOT_EXAMPLES,
  buildFewShotSection,
  buildSynonymsSection,
  buildNormalizationSection,
  buildClassificationSection,
} from "./brain";
