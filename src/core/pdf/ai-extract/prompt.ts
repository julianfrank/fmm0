import {
  buildFewShotSection,
  buildSynonymsSection,
  buildNormalizationSection,
  buildClassificationSection,
} from "../../kanaku-brain";

export function buildExtractionPrompt(fileName: string, clipped: string): string {
  return `You extract financial transactions from a statement PDF text.
Return ONLY a JSON array. No prose, no markdown, no code fences.

STATEMENT SCHEMA (Kanaku Brain)
Each item must have these fields:
{
  "date": "YYYY-MM-DD",
  "description": "payee or merchant or transaction description",
  "amount": number,           // signed: positive = money in/deposit/credit/refund, negative = money out/charge/debit/payment
  "running_balance": number or null,
  "transaction_id": "string or null",
  "category": "one of: food, transport, education, entertainment, clothes, subscriptions, health, housing, utilities, other",
  "check_number": "string or null"
}

FIELD SYNONYMS (map statement column names to these fields)
${buildSynonymsSection()}

NORMALIZATION RULES
${buildNormalizationSection()}

CLASSIFICATION HINTS
${buildClassificationSection()}

FEW-SHOT EXAMPLES (learn from these real rows)
${buildFewShotSection()}

RULES
- Include EVERY transaction you can find.
- date must be YYYY-MM-DD. Convert if needed.
- amount sign: positive = money in/deposit/credit/refund. negative = money out/charge/debit/payment.
- If debit/credit columns are separate, use sign accordingly (debit → negative, credit → positive).
- category must be one of the allowed values. Use "other" when unsure.
- running_balance is the balance after this row, or null if not present.
- For multi-account statements, tag each row with its account in the description if helpful.
- Use null when a field is not present.
- Return ONLY the JSON array.

Statement file name: ${fileName}

Statement text:
"""
${clipped}
"""`;
}
