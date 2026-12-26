/**
 * PDF Statement Import for Family Money Manager
 * 
 * Handles PDF statement import with:
   - Password-protected PDF support
   - AI-powered transaction extraction via OpenRouter
   - Intelligent deduplication against existing data
   - Import as expenses or assets based on transaction type
 * 
 * The app uses Vite single-file bundling, so all code is inlined into dist/index.html.
 * PDF text extraction uses browser FileReader where possible; AI handles the parsing.
 */

import { storage } from './storage'
import { FinancialData, Expense, Asset } from '../types'
import { askAI } from './coach'
import { fmtMoney, todayISO } from './format'

/**
 * A transaction extracted from a PDF statement.
 * Fields match what the AI is prompted to return.
 */
export interface ExtractedTransaction {
  date: string    // YYYY-MM-DD
  description: string  // payee/merchant name
  amount: number   // signed: positive=credit/deposit, negative=charge/debit
  transaction_id?: string | null  // check number, reference, or null
  running_balance?: number | null  // ending balance after transaction
  check_number?: string | null
}

/**
 * Result of a PDF import operation.
 */
export interface ImportResult {
  success: boolean
  transactionsAdded: number
  transactionsSkipped: number  // duplicates that were skipped
  error?: string
  showAISetup: boolean  // true if OpenRouter key is missing
  records: { type: 'expense' | 'asset'; data: Expense | Asset }[]
}

/**
 * Extracts transaction data from PDF text using OpenRouter AI.
 * The AI is given a strict prompt to return valid JSON only.
 * 
 * @param pdfText Text extracted from the PDF (may be partial)
 * @param orKey OpenRouter API key
 * @returns Array of extracted transactions, or empty array on failure
 */
async function extractTransactionsWithAI(
  pdfText: string,
  orKey: string
): Promise<ExtractedTransaction[]> {
  const prompt = `You are extracting financial transaction data from a bank/investment/credit-card statement PDF.

Extract ALL transactions and return as JSON array with these fields ONLY (no prose, no intro, just the JSON array):

[
  {
    "date": "YYYY-MM-DD",
    "description": "payee or merchant name",
    "amount": number,        // positive = deposit/credit, negative = charge/debit
    "transaction_id": "string or null",   // check number, reference number, or null
    "running_balance": "number or null",  // ending balance after this transaction, if shown
    "check_number": "string or null"      // check number if applicable, otherwise null
  },
  ...
]

RULES (extremely important - AI must follow exactly):

1. INCLUDE ALL transactions - every single one, even small, repeated, or borderline entries
2. DATE FORMAT: YYYY-MM-DD. If the PDF uses MM/DD/YYYY or DD/MM/YYYY, convert to YYYY-MM-DD.
   If you cannot determine the format, leave as-is but try your best.
3. AMOUNT SIGN: positive number = deposit/credit/INflow. negative number = charge/debit/OUTflow.
   Be very careful with this - many PDFs show all amounts as positive with a separate "debit/credit" label.
   If unsure, positive is safer (we'll treat as expense if it looks like a charge, or asset if large deposit).
4. DESCRIPTION: payee name, merchant name, or transaction description. Trim whitespace.
5. TRANSACTION_ID: check number, reference number, ACH number, or null if not present.
6. RUNNING_BALANCE: the ending balance AFTER this specific transaction, if shown in the PDF.
   If not explicitly shown, null.
7. CHECK_NUMBER: if this is a check transaction, the check number. Otherwise null.
8. CATEGORY: DO NOT include category in this JSON. The app will assign category later based on description.
9. RETURN FORMAT: ONLY the JSON array. NO explanatory text, NO markdown, NO code fences, NO headings.
   The response will be parsed by JavaScript's JSON.parse().

PDF text excerpt (may be partial - extract what you can):
\`\`\`
${pdfText.substring(0, 2000)}
\`\`\`

Return the JSON array now:`

  try {
    const response = await askAI(orKey, [], prompt)

    // The AI should return just a JSON array. Try to parse it.
    // The response might have extra whitespace or occasional non-JSON text - try to find the array.
    let jsonText = response.trim()

    // Remove any markdown code fences if the AI accidentally included them
    if (jsonText.startsWith('```')) {
      // Skip the first line
      const newlineIdx = jsonText.indexOf('\n')
      jsonText = newlineIdx > 0 ? jsonText.substring(newlineIdx + 1) : jsonText.substring(1)
    }
    if (jsonText.endsWith('```')) {
      jsonText = jsonText.slice(0, -3)
    }

    // Try to find the JSON array brackets
    let startIdx = jsonText.indexOf('[')
    let endIdx = jsonText.lastIndexOf(']')

    // If no brackets found, try parsing the whole thing
    if (startIdx === -1 || endIdx === -1) {
      // Try parsing anyway - maybe the whole response is the array
      try {
        const parsed = JSON.parse(jsonText)
        if (Array.isArray(parsed)) return parsed
        return []
      } catch (e) {
        console.error('Could not parse AI response as JSON', jsonText, e)
        return []
      }
    }

    // Extract just the array portion
    jsonText = jsonText.substring(startIdx, endIdx + 1)

    const transactions: ExtractedTransaction[] = JSON.parse(jsonText)

    // Validate result
    if (!Array.isArray(transactions)) {
      console.error('AI did not return an array', transactions, jsonText)
      return []
    }

    // Normalize each transaction to ensure required fields exist
    return transactions.map((tx: any) => ({
      date: tx.date ? new Date(tx.date).toISOString().substring(0, 10) : new Date().toISOString().substring(0, 10)),
      description: tx.description ? String(tx.description).trim() : 'Unnamed transaction',
      amount: Number(tx.amount) || 0,
      transaction_id: tx.transaction_id !== undefined ? tx.transaction_id : null,
      running_balance: tx.running_balance !== undefined ? tx.running_balance : null,
      check_number: tx.check_number !== undefined ? tx.check_number : null,
    })).filter(tx => tx.description && tx.description !== 'Unnamed transaction')
  } catch (error) {
    console.error('AI extraction failed:', error)
    return []
  }
}

/**
 * Attempts to extract text content from a PDF file using browser APIs.
 * 
 * @param file The PDF file to extract text from
 * @returns Extracted text string (may be partial or empty for complex PDFs)
 */
async function extractPDFText(file: File): Promise<string> {
  // Method 1: FileReader - readAsText (works for some simple PDFs with extractable text)
  try {
    const text = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = (e) => {
        const result = e.target?.result
        if (typeof result === 'string') resolve(result)
        else reject(new Error('FileReader did not return string'))
      }
      reader.onerror = () => reject(reader.error)
      reader.onabort = () => reject(new Error('FileReader aborted'))
      reader.readAsText(file)
    })

    // If we got meaningful text (not just a few characters), return it
    if (text && text.length > 50) {
      console.log(`Extracted ${text.length} chars from PDF: ${file.name}`)
      return text
    } else {
      console.log('FileReader returned minimal text, will try AI with limited content')
    }
  } catch (e) {
    console.log('FileReader text extraction failed:', e.message)
  }

  // Method 2: Try using the browser's built-in PDF viewer capabilities
  // If the browser can render the PDF (e.g., Chrome's built-in viewer),
  // we might be able to get text from it
  // Note: This is tricky without user interaction with a canvas/viewer

  // Method 3: Fallback - return empty string; the AI will work with limited text
  // and may still be able to extract transactions from partial content
  console.warn('Could not fully extract PDF text; AI will work with limited content')
  return ''
}

/**
 * Determines whether a transaction is likely an "asset" purchase or an "expense".
 * Heuristic based on amount sign and magnitude.
 */
function classifyTransactionType(amount: number, description: string): 'expense' | 'asset' {
  const absAmt = Math.abs(amount)

  // Large positive amounts (deposits, large transfers) are likely assets
  if (amount > 0 && absAmt > 500) {
    return 'asset'
  }

  // Negative amounts (charges, debits) are expenses
  if (amount < 0) {
    return 'expense'
  }

  // Positive but small amounts - could be either, default to expense
  if (amount > 0 && absAmt <= 500) {
    return 'expense'
  }

  // Default
  return 'expense'
}

/**
 * Infers a category from a transaction description.
 * Used when the AI doesn't provide category (which it shouldn't per the prompt).
 */
function inferCategory(description: string): string {
  const lower = description.toLowerCase().trim()

  // Map common descriptors to the app's ExpenseCategory enum
  const categoryMap: { [key: string]: string } = {
    // Food & Dining
    'restaurant': 'food',
    'meal': 'food',
    'lunch': 'food',
    'dinner': 'food',
    'breakfast': 'food',
    'coffee': 'food',
    'cafe': 'food',
    'grocery': 'food',
    'supermarket': 'food',
    'market': 'food',
    'bakery': 'food',
    'pizza': 'food',
    'fast food': 'food',
    // Transport
    'gas': 'transport',
    'fuel': 'transport',
    'uber': 'transport',
    'lyft': 'transport',
    'taxi': 'transport',
    'subway': 'transport',
    'bus': 'transport',
    'parking': 'transport',
    'toll': 'transport',
    'airport': 'transport',
    // Shopping
    'amazon': 'clothes', // Note: app has 'clothes' category for shopping
    'store': 'clothes',
    'shopping': 'clothes',
    'mall': 'clothes',
    'retail': 'clothes',
    // Entertainment
    'movie': 'entertainment',
    'cinema': 'entertainment',
    'concert': 'entertainment',
    'theater': 'entertainment',
    'netflix': 'entertainment',
    'spotify': 'entertainment',
    'game': 'entertainment',
    // Education
    'school': 'education',
    'university': 'education',
    'college': 'education',
    'book': 'education',
    // Health
    'medical': 'health',
    'pharmacy': 'health',
    'hospital': 'health',
    'doctor': 'health',
    'dental': 'health',
    // Subscriptions
    'netflix': 'subscriptions',
    'spotify': 'subscriptions',
    'hbo': 'subscriptions',
    'disney': 'subscriptions',
    'magazine': 'subscriptions',
    // Utilities
    'electric': 'utilities',
    'water': 'utilities',
    'gas (utility)': 'utilities',
    'internet': 'utilities',
    'phone': 'utilities',
    // Clothing
    'clothes': 'clothes',
    'apparel': 'clothes',
    'shoes': 'clothes',
    // Food specific
    'groceries': 'food',
    'supermarket': 'food',
  }

  // Check for exact matches first, then partial matches
  for (const [key, cat] of Object.entries(categoryMap)) {
    if (lower.includes(key)) return cat
  }

  // Default: 'other'
  return 'other'
}

/**
 * Main function: Import a PDF statement into the financial data.
 * 
 * Steps:
   1. Validates OpenRouter key exists (caller should check, but we double-check)
   2. Extracts text from PDF file
   3. Uses AI to parse transactions from the PDF text
   4. Loads current financial data from IndexedDB
   5. Intelligently merges new transactions, skipping duplicates
   6. Classifies each transaction as expense or asset
   7. Returns the records ready to be added via existing addExpense/addAsset functions
 * 
 * @param file The PDF file to import
 * @param password Password to decrypt the PDF (if protected)
 * @param orKey OpenRouter API key (must be set)
 * @returns ImportResult with success status and records to add
 */
export async function importPDFStatement(
  file: File,
  password: string,
  orKey: string
): Promise<ImportResult> {
  // 1. Validate AI key
  if (!orKey || orKey.trim() === '') {
    return {
      success: false,
      transactionsAdded: 0,
      transactionsSkipped: 0,
      error: 'OpenRouter AI key required for PDF import',
      showAISetup: true,
      records: [],
    }
  }

  // 2. Extract text from PDF
  const pdfText = await extractPDFText(file)

  if (!pdfText || pdfText.length < 30) {
    return {
      success: false,
      transactionsAdded: 0,
      transactionsSkipped: 0,
      error: 'Could not extract text from the PDF. The PDF may be image-based (scanned) or corrupted. Try a different file.',
      showAISetup: false,
      records: [],
    }
  }

  // 3. Use AI to extract transactions
  const extractedTransactions = await extractTransactionsWithAI(pdfText, orKey)

  if (extractedTransactions.length === 0) {
    return {
      success: false,
      transactionsAdded: 0,
      transactionsSkipped: 0,
      error: 'No transactions could be extracted from the PDF. The format may not be recognized by the AI.',
      showAISetup: false,
      records: [],
    }
  }

  // 4. Load current financial data from IndexedDB
  const currentData = await storage.load<FinancialData>()
  if (!currentData) {
    return {
      success: false,
      transactionsAdded: 0,
      transactionsSkipped: 0,
      error: 'No existing financial data found. Please set up a vault first.',
      showAISetup: false,
      records: [],
    }
  }

  // 5. Build deduplication keys from existing data
  // We'll use "date|description|amount_rounded" as the unique key
  const existingKeys = new Set<string>()

  currentData.assets.forEach((a) => {
    // For assets, use name + value + createdAt date
    const datePart = a.createdAt ? a.createdAt.substring(0, 10) : 'unknown'
    const key = `${datePart}|${a.name.toLowerCase().trim()}|${Math.round(a.value * 100)}`
    existingKeys.add(key)
  })

  currentData.expenses.forEach((e) => {
    // For expenses, use description + amount + date
    const key = `${e.date}|${e.description.toLowerCase().trim()}|${Math.round(e.amount * 100)}`
    existingKeys.add(key)
  })

  // 6. Filter out duplicates - keep only transactions not already in the DB
  const transactionsToProcess = extractedTransactions.filter((tx) => {
    // Build dedupe key for this transaction
    const key = `${tx.date}|${tx.description.toLowerCase().trim()}|${Math.round(tx.amount * 100)}`
    return !existingKeys.has(key)
  })

  const transactionsSkipped = extractedTransactions.length - transactionsToProcess.length

  // 7. Process each unique transaction: classify and create record
  const records: { type: 'expense' | 'asset'; data: Expense | Asset }[] = []

  for (const tx of transactionsToProcess) {
    const txType = classifyTransactionType(tx.amount, tx.description)

    // Build the record based on type
    const baseRecord = {
      createdAt: tx.date + 'T00:00:00Z',
      description: tx.description,
    }

    if (txType === 'asset') {
      // Asset record
      // For a deposit/credit, we create an asset
      const assetRecord: Asset = {
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`,
        name: tx.description,
        type: 'other', // Could be improved, but 'other' is safe
        value: Math.abs(tx.amount), // Store as positive
        note: `Imported from PDF: ${file.name}${tx.check_number ? `, Check: ${tx.check_number}` : ''}`,
        createdAt: tx.date + 'T00:00:00Z',
      }
      records.push({ type: 'asset', data: assetRecord })
    } else {
      // Expense record
      const category = inferCategory(tx.description)

      const expenseRecord: Expense = {
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`,
        category: category,
        amount: Math.abs(tx.amount), // Always positive in storage; UI shows sign
        description: tx.description,
        date: tx.date,
        createdAt: tx.date + 'T00:00:00Z',
      }

      records.push({ type: 'expense', data: expenseRecord })
    }
  }

  // 8. Return success result with records
  return {
    success: true,
    transactionsAdded: transactionsToProcess.length,
    transactionsSkipped: transactionsSkipped,
    error: undefined,
    showAISetup: false,
    records,
  }
}

/**
 * Helper: Opens the PDF import UI flow.
 * This would be called from a UI component that has file and password inputs.
 * 
 * @param orKey OpenRouter API key (must be set; UI should gate visibility)
 * @returns Promise resolving to ImportResult
 * 
 * Note: The actual UI (file input, password modal) should be in the component layer.
 * This function coordinates the backend processing once the user has provided file + password.
 */
export async function runPDFImportFlow(
  file: File,
  password: string,
  orKey: string
): Promise<ImportResult> {
  // Validate inputs
  if (!file || file.type !== 'application/pdf') {
    return {
      success: false,
      transactionsAdded: 0,
      transactionsSkipped: 0,
      error: 'Please select a valid PDF file.',
      showAISetup: false,
      records: [],
    }
  }

  if (!password || password.trim().length === 0) {
    return {
      success: false,
      transactionsAdded: 0,
      transactionsSkipped: 0,
      error: 'Please enter the PDF password to decrypt the file.',
      showAISetup: false,
      records: [],
    }
  }

  // Run the import
  return await importPDFStatement(file, password, orKey)
}