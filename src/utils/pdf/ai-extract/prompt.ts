export function buildExtractionPrompt(fileName: string, clipped: string): string {
  return `You extract financial transactions from a statement PDF text.
Return ONLY a JSON array. No prose, no markdown, no code fences.

Each item must have these fields:
{
  "date": "YYYY-MM-DD",
  "description": "payee or merchant or transaction description",
  "amount": number,
  "running_balance": number or null,
  "transaction_id": "string or null",
  "category": "one of: food, transport, education, entertainment, clothes, subscriptions, health, housing, utilities, other",
  "check_number": "string or null"
}

Rules:
- Include EVERY transaction you can find.
- date must be YYYY-MM-DD. Convert if needed.
- amount sign: positive = money in/deposit/credit/refund. negative = money out/charge/debit/payment.
- If debit/credit columns are separate, use sign accordingly.
- category must be one of the allowed values.
- Use null when a field is not present.
- Return ONLY the JSON array.

Statement file name: ${fileName}

Statement text:
"""
${clipped}
"""`;
}
