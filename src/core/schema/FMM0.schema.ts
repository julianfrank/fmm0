/**
 * FMM0.schema.ts
 *
 * Export and import data schema documentation for the Family Money Manager (FMM0) application.
 *
 * This file describes:
 *   1. The FinancialData domain model (decrypted in-memory types from src/types.ts).
 *   2. The Export Envelope — the JSON structure produced by `storage.buildExportPayload()`.
 *   3. The Import Payload — the JSON structure accepted by `decodeExportPayload()`.
 *   4. The JSON Schema (Draft-07) downloaded via the UI's "Download JSON Schema" button.
 *   5. Export filename conventions.
 *
 * KEY DESIGN NOTES
 * - Leaf values (string / number / boolean) inside every data array or object are encrypted
 *   via AES-GCM (Web Crypto, PBKDF2-SHA-256, 100k iterations, fixed public salt) and stored
 *   as base64-encoded ciphertext strings. Property names and nesting structure remain plaintext.
 * - The export envelope ALWAYS includes a `version` tag (`"1.1"`) and an `exportedAt` ISO-8601 timestamp.
 * - Import silently drops missing top-level keys; missing fields are filled with defaults by
 *   `normalizeData()` and `ensureMembersFromData()`.
 * - The JSON Schema (FMM0FinancialDataSchema) describes the **decrypted** FinancialData shape —
 *   it is the contract for alternate UI builders, NOT the encrypted export format.
 * - Lost password = permanent data loss. The encryption key is derived from the password ONLY.
 */

import type {
  Asset,
  Expense,
  MonthlyNetworth,
  Profile,
  FamilyMember,
  PdfExtract,
  BudgetLine,
  Goal,
} from "../types";

// ---------------------------------------------------------------------------
// 1. EXPORT ENVELOPE — produced by storage.buildExportPayload()
// ---------------------------------------------------------------------------

/**
 * Represents the full export payload returned by `storage.buildExportPayload(data)`.
 *
 * ENCRYPTION RULES:
 * - Every leaf primitive (string, number, boolean) is recursively encrypted via AES-GCM
 *   and replaced with a base64-encoded ciphertext string.
 * - Arrays and objects retain their shape; only leaf positions become ciphertext strings.
 * - Property names and nesting keys are **never encrypted** — they stay plaintext so the
 *   envelope structure is inspectable without the password.
 * - `null` and `undefined` are passed through unchanged (they become `null` in JSON).
 *
 * The envelope always contains every key from `EXPORT_DATA_KEYS` (see src/utils/storage.ts):
 *   assets, expenses, networthHistory, extracts, goals, budgetLines, members,
 *   profile, orKey, orModel, primaryProvider.
 * Each may be `null` if the original value was empty/missing.
 *
 * Additionally the envelope carries:
 *   - `version`: always `"1.1"` (SCHEMA_VERSION).
 *   - `exportedAt`: ISO-8601 timestamp when the export was created.
 *
 * EXAMPLE ENCRYPTED EXPORT ENVELOPE (values shown as "ENCRYPTED_BASE64" placeholders;
 * real exports contain full AES-GCM ciphertext base64 strings):
 *
 * ```json
 * {
 *   "version": "1.1",
 *   "exportedAt": "2026-12-30T14:30:00.000Z",
 *   "assets": [
 *     {
 *       "id": "ENCRYPTED_BASE64",
 *       "name": "ENCRYPTED_BASE64",
 *       "type": "ENCRYPTED_BASE64",
 *       "value": "ENCRYPTED_BASE64",
 *       "note": "ENCRYPTED_BASE64",
 *       "createdAt": "ENCRYPTED_BASE64",
 *       "transactionId": "ENCRYPTED_BASE64",
 *       "runningBalance": "ENCRYPTED_BASE64",
 *       "checkNumber": "ENCRYPTED_BASE64",
 *       "sourceFile": "ENCRYPTED_BASE64",
 *       "memberId": "ENCRYPTED_BASE64",
 *       "memberName": "ENCRYPTED_BASE64"
 *     }
 *   ],
 *   "expenses": [],
 *   "networthHistory": [],
 *   "extracts": [],
 *   "goals": [],
 *   "budgetLines": [],
 *   "members": [],
 *   "profile": { "name": "ENCRYPTED_BASE64" },
 *   "orKey": "ENCRYPTED_BASE64",
 *   "orModel": "ENCRYPTED_BASE64",
 *   "primaryProvider": "ENCRYPTED_BASE64"
 * }
 * ```
 *
 * @see storage.buildExportPayload (src/utils/storage.ts)
 * @see EXPORT_DATA_KEYS (src/utils/storage.ts)
 * @see decodeExportPayload (src/utils/storage.ts)
 */
export type ExportEnvelope = {
  /** Schema version tag — always "1.1". Used by decode to reject mismatched versions. */
  version: "1.1";
  /** ISO-8601 timestamp of export creation (local time). */
  exportedAt: string;

  /** Encrypted asset records — each leaf value is a base64 AES-GCM ciphertext. */
  assets: unknown[];
  /** Encrypted expense records. */
  expenses: unknown[];
  /** Encrypted monthly net-worth history records. */
  networthHistory: unknown[];
  /** Encrypted PDF extract records (each contains an array of transactions). */
  extracts: unknown[];
  /** Encrypted savings goal records. */
  goals: unknown[];
  /** Encrypted budget line records. */
  budgetLines: unknown[];
  /** Encrypted family member records. */
  members: unknown[];
  /** Optional user profile; the `name` leaf is encrypted. `null` if not set. */
  profile: { name: string } | null;
  /** Encrypted OpenRouter API key, or `null` if not configured. */
  orKey: string | null;
  /** Encrypted OpenRouter model identifier (e.g. "openrouter/free"), or `null`. */
  orModel: string | null;
  /** Encrypted primary AI provider, or `null`. */
  primaryProvider: "openrouter" | "browser-ai" | null;
};

// ---------------------------------------------------------------------------
// 2. IMPORT PAYLOAD — accepted by decodeExportPayload()
// ---------------------------------------------------------------------------

/**
 * The shape of a JSON payload that may be passed to `decodeExportPayload(raw)`.
 *
 * This is the **decrypted** representation that the import pipeline reconstructs from
 * an encrypted export envelope. After decryption, missing top-level keys are simply
 * absent from the returned `Partial<FinancialData>` object. The caller then passes
 * the result through `normalizeData()` which fills defaults, and `ensureMembersFromData()`
 * which resolves member references.
 *
 * VALIDATION RULES (enforced by `decodeExportPayload`):
 * - `raw` must be a JSON object (not an array).
 * - If a `version` property is present, its value **must** equal `"1.1"`.
 * - For each key in `EXPORT_DATA_KEYS` that is present and not `null`, every leaf
 *   value **must** be a valid base64-encoded AES-GCM ciphertext. Plaintext numbers,
 *   booleans, or strings at leaf positions cause a rejection error ("plaintext").
 * - `null` values are preserved as `null` in the decoded output.
 *
 * EXAMPLE DECRYPTED IMPORT PAYLOAD (what `decodeExportPayload` returns after
 * successful decryption, ready for `normalizeData`):
 *
 * ```ts
 * {
 *   version: "1.1",
 *   exportedAt: "2026-12-30T14:30:00.000Z",
 *   assets: [
 *     {
 *       id: "a1",
 *       name: "Cash",
 *       type: "cash",
 *       value: 100,
 *       note: null,
 *       createdAt: "2026-01-01T00:00:00.000Z",
 *       transactionId: null,
 *       runningBalance: null,
 *       checkNumber: null,
 *       sourceFile: "",
 *       memberId: "m1",
 *       memberName: "Alex"
 *     }
 *   ],
 *   expenses: [
 *     {
 *       id: "e1",
 *       category: "food",
 *       amount: 25.50,
 *       description: "Lunch",
 *       date: "2026-01-15",
 *       createdAt: "2026-01-15T12:30:00.000Z",
 *       transactionId: null,
 *       runningBalance: null,
 *       checkNumber: null,
 *       sourceFile: "",
 *       memberId: "m1",
 *       memberName: "Alex"
 *     }
 *   ],
 *   networthHistory: [
 *     { month: "2026-01", totalAssets: 100, totalExpenses: 25.50, networth: 74.50 }
 *   ],
 *   extracts: [],
 *   goals: [],
 *   budgetLines: [],
 *   members: [
 *     { id: "m1", name: "Alex", aliases: [], createdAt: "2026-01-01T00:00:00.000Z", source: "manual" }
 *   ],
 *   orKey: null,
 *   orModel: null,
 *   primaryProvider: null,
 *   profile: { name: "Alex" }
 * }
 * ```
 *
 * @see decodeExportPayload (src/utils/storage.ts)
 * @see useFinancialData.importData (src/app/useFinancialData.ts)
 * @see normalizeData (src/utils/storage.ts)
 */
export type ImportPayload = {
  /**
   * Schema version tag. Must be `"1.1"` if present; omitted payloads are accepted
   * for backward compatibility with older exports (pre-version).
   */
  version?: "1.1";

  /** ISO-8601 timestamp when the original export was created. */
  exportedAt: string;

  /** Decrypted asset records (plain objects after AES-GCM decryption). */
  assets?: Asset[];
  /** Decrypted expense records. */
  expenses?: Expense[];
  /** Decrypted monthly net-worth history records. */
  networthHistory?: MonthlyNetworth[];
  /** Decrypted PDF extract records. */
  extracts?: PdfExtract[];
  /** Decrypted savings goal records. */
  goals?: Goal[];
  /** Decrypted budget line records. */
  budgetLines?: BudgetLine[];
  /** Decrypted family member records. */
  members?: FamilyMember[];
  /** Optional user profile with plain `name`. `null` if not set in the export. */
  profile?: Profile | null;
  /** Decrypted OpenRouter API key, or `null`. */
  orKey?: string | null;
  /** Decrypted OpenRouter model identifier, or `null`. */
  orModel?: string | null;
  /** Decrypted primary AI provider, or `null`. */
  primaryProvider?: "openrouter" | "browser-ai" | null;
};

// ---------------------------------------------------------------------------
// 3. JSON SCHEMA (downloaded via "Download JSON Schema" button)
// ---------------------------------------------------------------------------

/**
 * JSON Schema (Draft-07) describing the **decrypted** Family Money Manager `FinancialData`
 * structure. This schema is downloaded by clicking "Download JSON Schema" in the
 * Settings → Data & schema section. It is intended for alternate UI builders, code
 * generation tools, or documentation — it represents the plain data contract, NOT the
 * encrypted export envelope.
 *
 * NOTES:
 * - The schema marks `assets`, `expenses`, and `networthHistory` as required; all other
 *   properties are optional.
 * - Enum values correspond to the TypeScript type definitions in `src/types.ts`. The
 *   authoritative source of truth is the TS types (e.g. `AssetType` includes `"electronics"`
 *   which the schema enum currently omits — keep in sync when updating).
 * - The `version` property is documented as a `const` `"1.1"`.
 * - `additionalProperties: false` — the schema is closed; unknown keys are invalid.
 *
 * FULL SCHEMA OBJECT (can be consumed directly by JSON Schema validators):
 */
export const FMM0FinancialDataSchema = {
  $schema: "http://json-schema.org/draft-07/schema#" as const,
  title: "Family Money Manager Financial Data" as const,
  version: "1.1" as const,
  type: "object" as const,
  required: ["ledger", "networthHistory"] as const,
  properties: {
    version: {
      type: "string",
      title: "Schema Version",
      const: "1.1",
    } as const,
    ledger: {
      type: "object",
      title: "Double-entry Ledger (canonical)",
      required: ["accounts", "entries"] as const,
      properties: {
        accounts: {
          type: "array",
          title: "Accounts",
          items: {
            type: "object",
            required: ["id", "name", "type"] as const,
            properties: {
              id: { type: "string" },
              name: { type: "string" },
              type: {
                type: "string",
                enum: ["asset", "liability", "equity", "income", "expense"] as const,
              },
              subtype: { type: ["string", "null"] },
              system: { type: "boolean" },
              archived: { type: "boolean" },
            },
          },
        } as const,
        entries: {
          type: "array",
          title: "Journal Entries",
          items: {
            type: "object",
            required: ["id", "date", "month", "memo", "source", "postings", "createdAt"] as const,
            properties: {
              id: { type: "string" },
              date: { type: "string" },
              month: { type: "string", pattern: "^\\d{4}-\\d{2}$" },
              memo: { type: "string" },
              source: {
                type: "string",
                enum: [
                  "manual",
                  "migration",
                  "reconciliation",
                  "import",
                  "ai-review",
                  "system",
                ] as const,
              },
              createdAt: { type: "string" },
              postings: {
                type: "array",
                items: {
                  type: "object",
                  required: ["accountId", "amount", "side"] as const,
                  properties: {
                    accountId: { type: "string" },
                    amount: { type: "number" },
                    side: { type: "string", enum: ["debit", "credit"] as const },
                    note: { type: ["string", "null"] },
                    memberId: { type: ["string", "null"] },
                    memberName: { type: ["string", "null"] },
                  },
                },
              },
              meta: { type: "object" },
            },
          },
        } as const,
      } as const,
    } as const,
    assets: {
      type: "array",
      title: "Assets",
      items: {
        type: "object",
        required: ["id", "name", "type", "value", "createdAt"] as const,
        properties: {
          id: { type: "string" } as const,
          name: { type: "string" } as const,
          type: {
            type: "string",
            enum: [
              "cash",
              "savings",
              "investments",
              "gold",
              "vehicle",
              "electronics",
              "land",
              "building",
              "other",
            ] as const,
            // Note: TS AssetType also includes "electronics" — see src/types.ts
          } as const,
          value: { type: "number" } as const,
          note: { type: ["string", "null"] } as const,
          createdAt: { type: "string", format: "date-time" } as const,
          transactionId: { type: ["string", "null"] } as const,
          runningBalance: { type: ["number", "null"] } as const,
          checkNumber: { type: ["string", "null"] } as const,
          sourceFile: { type: ["string", "null"] } as const,
          memberId: { type: ["string", "null"] } as const,
          memberName: { type: ["string", "null"] } as const,
        } as const,
      } as const,
    } as const,
    expenses: {
      type: "array",
      title: "Expenses",
      items: {
        type: "object",
        required: ["id", "category", "amount", "date", "createdAt"] as const,
        properties: {
          id: { type: "string" } as const,
          category: {
            type: "string",
            enum: [
              "food",
              "transport",
              "education",
              "entertainment",
              "clothes",
              "subscriptions",
              "health",
              "housing",
              "utilities",
              "other",
            ] as const,
          } as const,
          amount: { type: "number" } as const,
          description: { type: "string" } as const,
          date: { type: "string", format: "date" } as const,
          createdAt: { type: "string" } as const,
          transactionId: { type: ["string", "null"] } as const,
          runningBalance: { type: ["number", "null"] } as const,
          checkNumber: { type: ["string", "null"] } as const,
          sourceFile: { type: ["string", "null"] } as const,
          memberId: { type: ["string", "null"] } as const,
          memberName: { type: ["string", "null"] } as const,
        } as const,
      } as const,
    } as const,
    networthHistory: {
      type: "array",
      title: "Net Worth History",
      items: {
        type: "object",
        required: ["month", "totalAssets", "totalExpenses", "networth"] as const,
        properties: {
          month: { type: "string", pattern: "^\\d{4}-\\d{2}$" } as const,
          totalAssets: { type: "number" } as const,
          totalExpenses: { type: "number" } as const,
          networth: { type: "number" } as const,
        } as const,
      } as const,
    } as const,
    extracts: {
      type: "array",
      title: "PDF Extract Records",
      items: {
        type: "object",
        required: ["id", "fileName", "extractedAt"] as const,
        properties: {
          id: { type: "string" } as const,
          fileName: { type: "string" } as const,
          extractedAt: { type: "string", format: "date-time" } as const,
          transactions: { type: "array", items: { type: "object" } } as const,
          memberId: { type: ["string", "null"] } as const,
          memberName: { type: ["string", "null"] } as const,
        } as const,
      } as const,
    } as const,
    goals: {
      type: "array",
      title: "Savings Goals",
      items: {
        type: "object",
        required: [
          "id",
          "name",
          "targetAmount",
          "savedSoFar",
          "targetDate",
          "category",
          "priority",
        ] as const,
        properties: {
          id: { type: "string" } as const,
          name: { type: "string" } as const,
          targetAmount: { type: "number" } as const,
          savedSoFar: { type: "number" } as const,
          targetDate: { type: "string" } as const,
          category: { type: "string" } as const,
          priority: { type: "string", enum: ["high", "medium", "low"] } as const,
        } as const,
      } as const,
    } as const,
    budgetLines: {
      type: "array",
      title: "Budget Lines",
      items: {
        type: "object",
        required: ["id", "category", "item", "budgeted"] as const,
        properties: {
          id: { type: "string" } as const,
          category: {
            type: "string",
            enum: ["income", "fixed-spend", "variable-spend", "savings-debt"] as const,
          } as const,
          item: { type: "string" } as const,
          budgeted: { type: "number" } as const,
          notes: { type: ["string", "null"] } as const,
        } as const,
      } as const,
    } as const,
    members: {
      type: "array",
      title: "Family Members",
      items: {
        type: "object",
        required: ["id", "name", "createdAt", "source"] as const,
        properties: {
          id: { type: "string" } as const,
          name: { type: "string" } as const,
          aliases: { type: "array", items: { type: "string" } } as const,
          createdAt: { type: "string" } as const,
          source: { type: "string", enum: ["manual", "import", "discovered"] } as const,
        } as const,
      } as const,
    } as const,
    profile: {
      type: ["object", "null"],
      title: "Profile",
      properties: {
        name: { type: "string" } as const,
      } as const,
    } as const,
    orKey: { type: ["string", "null"] } as const,
    orModel: { type: ["string", "null"] } as const,
    primaryProvider: {
      type: ["string", "null"],
      title: "Primary Provider",
      enum: ["openrouter", "browser-ai", null] as const,
    } as const,
    exportedAt: {
      type: "string",
      format: "date-time",
    } as const,
  } as const,
  additionalProperties: false as const,
} as const;

// ---------------------------------------------------------------------------
// 4. EXPORT FILENAME CONVENTION
// ---------------------------------------------------------------------------

/**
 * Generates the download filename for an exported JSON file.
 *
 * FORMAT:
 *   `<profileName>-<YYYY-MMM-DD-HH-MM>.fmm0.json`
 *
 * RULES:
 * - `profileName` = `data.profile?.name` (trimmed). If empty/undefined/null → `"profile"`.
 * - Sanitization (Windows-safe):
 *     * Illegal filename characters `\ / : * ? " < > |` are replaced by `-`.
 *     * Sequences of whitespace become a single `-`.
 *     * Leading and trailing `-` are trimmed.
 *     * If the result is empty after sanitization, default to `"profile"`.
 * - Timestamp is the **local** time at export, formatted as `YYYY-MMM-DD-HH-MM`
 *   (e.g. `2026-Dec-30-14-30`). Month is three-letter English abbreviation.
 * - Extension is always `.fmm0.json` to identify Family Money Manager exports.
 *
 * EXAMPLES:
 *   - `exportFileName("Alex")`         → `"Alex-2026-Dec-30-14-30.fmm0.json"`
 *   - `exportFileName(null)`           → `"profile-2026-Dec-30-14-30.fmm0.json"`
 *   - `exportFileName("")`             → `"profile-2026-Dec-30-14-30.fmm0.json"`
 *   - `exportFileName("Bad/Name: *?")` → `"Bad-Name---2026-Dec-30-14-30.fmm0.json"`
 *
 * @see exportFileName (src/utils/exportFileName.ts) — actual implementation used by ExportCard.
 */

// ---------------------------------------------------------------------------
// 5. ROUND-TRIP EXAMPLE (conceptual flow)
// ---------------------------------------------------------------------------

/*
// 1. Start with in-memory FinancialData (decrypted, plain objects)
const originalData: FinancialData = {
  assets: [
    { id: "a1", name: "Cash", type: "cash", value: 8500, createdAt: "2022-01-01T00:00:00.000Z" }
  ],
  expenses: [],
  networthHistory: [],
  extracts: [],
  goals: [],
  budgetLines: [],
  members: [],
  orKey: null,
  profile: { name: "Alex" },
  orModel: null,
  primaryProvider: null,
};

// 2. Export: storage.buildExportPayload(originalData) → ExportEnvelope
//    Every leaf value becomes a base64 AES-GCM ciphertext.
//    version + exportedAt are added as plaintext.

// 3. The envelope is JSON.stringified and downloaded as
//    "Alex-2026-Dec-30-14-30.fmm0.json"

// 4. Import: user selects the .json file → ImportCard reads text → JSON.parse →
//    useFinancialData.importData(raw) → decodeExportPayload(raw) →
//    ImportPayload (decrypted plain objects) → normalizeData() → FinancialData

// 5. Result is identical to originalData (modulo member auto-discovery).
*/

/**
 * Module note: This file is documentation-first. The actual runtime implementations live in:
 * - `src/types.ts` — FinancialData and all sub-types.
 * - `src/utils/storage.ts` — `buildExportPayload`, `decodeExportPayload`, `normalizeData`,
 *   encryption/decryption primitives, `EXPORT_DATA_KEYS`, `SCHEMA_VERSION`.
 * - `src/utils/exportFileName.ts` — filename generation.
 * - `src/app/useFinancialData.ts` — `importData` handler.
 * - `src/components/settings/ExportCard.tsx` & `ImportCard.tsx` — UI wiring.
 */
