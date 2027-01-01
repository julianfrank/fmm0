import { useWebMCP } from "use-webmcp-tool";
import type { AppController } from "../core/controller";

const LIST_INPUT_SCHEMA = {
  type: "object",
  properties: {
    item_type: {
      type: "string",
      enum: ["asset", "expense"],
      description: "Which items to list.",
    },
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
      ],
      description: "Expense category filter (expenses only).",
    },
    asset_type: {
      type: "string",
      enum: [
        "cash",
        "savings",
        "investments",
        "gold",
        "electronics",
        "vehicle",
        "land",
        "building",
        "other",
      ],
      description: "Asset type filter (assets only).",
    },
    date_from: { type: "string", description: "Start date YYYY-MM-DD (expenses only)." },
    date_to: { type: "string", description: "End date YYYY-MM-DD (expenses only)." },
    page: { type: "integer", description: "1-based page number." },
    page_size: { type: "integer", description: "Items per page (max 20)." },
  },
  required: ["item_type"],
} as const;

const LIST_OUTPUT_SCHEMA = {
  type: "object",
  properties: {
    item_type: { type: "string", enum: ["asset", "expense"] },
    page: { type: "integer" },
    page_size: { type: "integer" },
    total_count: { type: "integer" },
    total_pages: { type: "integer" },
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          name: { type: "string" },
          description: { type: "string" },
          type: { type: "string" },
          category: { type: "string" },
          amount: { type: "number" },
          value: { type: "number" },
          date: { type: "string" },
          note: { type: ["string", "null"] },
        },
        required: ["id"],
      },
    },
    hint: { type: "string" },
  },
  required: ["item_type", "page", "page_size", "total_count", "total_pages", "items"],
} as const;

const ADD_INPUT_SCHEMA = {
  type: "object",
  properties: {
    item_type: { type: "string", enum: ["asset", "expense"], description: "Item kind to add." },
    name: { type: "string", description: "Asset name." },
    asset_type: {
      type: "string",
      enum: [
        "cash",
        "savings",
        "investments",
        "gold",
        "electronics",
        "vehicle",
        "land",
        "building",
        "other",
      ],
      description: "Asset type.",
    },
    value: { type: "number", description: "Asset value in INR." },
    note: { type: "string", description: "Optional asset note." },
    amount: { type: "number", description: "Expense amount in INR." },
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
      ],
      description: "Expense category.",
    },
    description: { type: "string", description: "Expense description." },
    date: {
      type: "string",
      description: "Expense date as YYYY-MM-DD or natural phrase like 'today' (resolved by app).",
    },
  },
  required: ["item_type"],
} as const;

const UPDATE_INPUT_SCHEMA = {
  type: "object",
  properties: {
    item_type: { type: "string", enum: ["asset", "expense"], description: "Item kind to update." },
    id: { type: "string", description: "Existing item id from list_money_items." },
    name: { type: "string", description: "New asset name." },
    asset_type: {
      type: "string",
      enum: [
        "cash",
        "savings",
        "investments",
        "gold",
        "electronics",
        "vehicle",
        "land",
        "building",
        "other",
      ],
      description: "New asset type.",
    },
    value: { type: "number", description: "New asset value in INR." },
    note: { type: "string", description: "New asset note." },
    amount: { type: "number", description: "New expense amount in INR." },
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
      ],
      description: "New expense category.",
    },
    description: { type: "string", description: "New expense description." },
    date: {
      type: "string",
      description: "New expense date as YYYY-MM-DD or natural phrase like 'today'.",
    },
  },
  required: ["item_type", "id"],
} as const;

const DELETE_INPUT_SCHEMA = {
  type: "object",
  properties: {
    item_type: { type: "string", enum: ["asset", "expense"], description: "Item kind to delete." },
    id: { type: "string", description: "Existing item id from list_money_items." },
  },
  required: ["item_type", "id"],
} as const;

const SUMMARY_INPUT_SCHEMA = { type: "object", properties: {} } as const;
const SUMMARY_OUTPUT_SCHEMA = {
  type: "object",
  properties: {
    month: { type: "string" },
    assets_total: { type: "number" },
    expenses_total: { type: "number" },
    net_worth: { type: "number" },
    asset_count: { type: "integer" },
    expense_count: { type: "integer" },
    currency: { type: "string" },
  },
  required: [
    "month",
    "assets_total",
    "expenses_total",
    "net_worth",
    "asset_count",
    "expense_count",
    "currency",
  ],
} as const;

const HISTORY_INPUT_SCHEMA = {
  type: "object",
  properties: {
    limit: { type: "integer", description: "Number of recent months to return (1-24)." },
  },
} as const;
const HISTORY_OUTPUT_SCHEMA = {
  type: "object",
  properties: {
    currency: { type: "string" },
    total_count: { type: "integer" },
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          month: { type: "string" },
          net_worth: { type: "number" },
          assets_total: { type: "number" },
          expenses_total: { type: "number" },
        },
        required: ["month", "net_worth", "assets_total", "expenses_total"],
      },
    },
    hint: { type: "string" },
  },
  required: ["currency", "total_count", "items"],
} as const;

const COACH_INPUT_SCHEMA = {
  type: "object",
  properties: {
    question: { type: "string", description: "The user's money or app question." },
  },
  required: ["question"],
} as const;
const COACH_OUTPUT_SCHEMA = {
  type: "object",
  properties: {
    question: { type: "string" },
    answer: { type: "string" },
    disclaimer: { type: "string" },
  },
  required: ["question", "answer", "disclaimer"],
} as const;

const STATUS_INPUT_SCHEMA = { type: "object", properties: {} } as const;
const STATUS_OUTPUT_SCHEMA = {
  type: "object",
  properties: {
    ready: { type: "boolean" },
    screen: { type: "string" },
    profile_name: { type: ["string", "null"] },
    ai_configured: { type: "boolean" },
    asset_count: { type: "integer" },
    expense_count: { type: "integer" },
    currency: { type: "string" },
  },
  required: [
    "ready",
    "screen",
    "profile_name",
    "ai_configured",
    "asset_count",
    "expense_count",
    "currency",
  ],
} as const;

const RENAME_INPUT_SCHEMA = {
  type: "object",
  properties: { name: { type: "string", description: "New profile display name." } },
  required: ["name"],
} as const;

const LOCK_INPUT_SCHEMA = {
  type: "object",
  properties: {
    confirm: { type: "boolean", description: "Must be true after explicit user confirmation." },
  },
  required: ["confirm"],
} as const;

const IMPORT_STATUS_INPUT_SCHEMA = { type: "object", properties: {} } as const;
const IMPORT_STATUS_OUTPUT_SCHEMA = {
  type: "object",
  properties: {
    ready: { type: "boolean" },
    ai_configured: { type: "boolean" },
    can_analyze: { type: "boolean" },
    reason: { type: "string" },
    currency: { type: "string" },
  },
  required: ["ready", "ai_configured", "can_analyze", "reason", "currency"],
} as const;

export function WebMcpTools({ controller }: { controller: AppController }) {
  const ready = controller.getSnapshot().screen === "ready";

  useWebMCP({
    name: "list_money_items",
    description:
      "Lists saved money items with totals and ids. Use when the user wants to see assets, expenses, or a filtered subset before adding, updating, or deleting.",
    inputSchema: LIST_INPUT_SCHEMA,
    outputSchema: LIST_OUTPUT_SCHEMA,
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    enabled: ready,
    async execute(input: any) {
      // HARD RULE: not-ready first (also enforced inside controller.webmcp)
      return controller.webmcp.listMoneyItems(input);
    },
  });

  useWebMCP({
    name: "add_money_item",
    description:
      "Adds a new asset or expense to the vault. Use when the user clearly provides the details for a money item to record.",
    inputSchema: ADD_INPUT_SCHEMA,
    annotations: { untrustedContentHint: true },
    enabled: ready,
    async execute(input: any) {
      return controller.webmcp.addMoneyItem(input);
    },
  });

  useWebMCP({
    name: "update_money_item",
    description:
      "Updates an existing asset or expense by id. Use when the user asks to change a specific saved money item after it has been identified.",
    inputSchema: UPDATE_INPUT_SCHEMA,
    annotations: { untrustedContentHint: true },
    enabled: ready,
    async execute(input: any) {
      return controller.webmcp.updateMoneyItem(input);
    },
  });

  useWebMCP({
    name: "delete_money_item",
    description:
      "Deletes an existing asset or expense by id. Use only when the user explicitly confirms deleting a specific identified money item.",
    inputSchema: DELETE_INPUT_SCHEMA,
    annotations: { consequentialHint: true },
    enabled: ready,
    async execute(input: any) {
      return controller.webmcp.deleteMoneyItem(input);
    },
  });

  useWebMCP({
    name: "get_money_summary",
    description:
      "Gets the current monthly money summary with totals and counts. Use when the user asks about net worth, totals, or overall money status.",
    inputSchema: SUMMARY_INPUT_SCHEMA,
    outputSchema: SUMMARY_OUTPUT_SCHEMA,
    annotations: { readOnlyHint: true },
    enabled: ready,
    async execute() {
      // HARD RULE: not-ready first (also enforced inside controller.webmcp)
      return controller.webmcp.getMoneySummary();
    },
  });

  useWebMCP({
    name: "get_net_worth_history",
    description:
      "Gets recent monthly net worth history. Use when the user asks how net worth changed over time or wants past months.",
    inputSchema: HISTORY_INPUT_SCHEMA,
    outputSchema: HISTORY_OUTPUT_SCHEMA,
    annotations: { readOnlyHint: true },
    enabled: ready,
    async execute(input: any) {
      return controller.webmcp.getNetWorthHistory(input || {});
    },
  });

  useWebMCP({
    name: "ask_money_coach",
    description:
      "Answers a money or app question using Coach Kanaku. Use when the user asks for a definition, how-to, or money concept explanation.",
    inputSchema: COACH_INPUT_SCHEMA,
    outputSchema: COACH_OUTPUT_SCHEMA,
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    enabled: ready,
    async execute(input: any) {
      return controller.webmcp.askMoneyCoach(input);
    },
  });

  useWebMCP({
    name: "get_app_status",
    description:
      "Gets safe app and vault status. Use when the user asks if they are unlocked, profile name, or AI setup status.",
    inputSchema: STATUS_INPUT_SCHEMA,
    outputSchema: STATUS_OUTPUT_SCHEMA,
    annotations: { readOnlyHint: true },
    enabled: ready,
    async execute() {
      // HARD RULE: not-ready first (also enforced inside controller.webmcp)
      return controller.webmcp.getAppStatus();
    },
  });

  useWebMCP({
    name: "rename_profile",
    description:
      "Renames the local profile display name. Use when the user clearly asks to change their profile name.",
    inputSchema: RENAME_INPUT_SCHEMA,
    annotations: { untrustedContentHint: true },
    enabled: ready,
    async execute(input: any) {
      return controller.webmcp.renameProfile(input);
    },
  });

  useWebMCP({
    name: "lock_vault",
    description:
      "Locks the vault and returns to unlock screen. Use only after the user explicitly confirms they want to lock now.",
    inputSchema: LOCK_INPUT_SCHEMA,
    annotations: { consequentialHint: true },
    enabled: ready,
    async execute(input: any) {
      return controller.webmcp.lockVault(input);
    },
  });

  useWebMCP({
    name: "get_import_status",
    description:
      "Gets safe PDF import readiness status. Use when the user asks if they can import a statement or why import is unavailable.",
    inputSchema: IMPORT_STATUS_INPUT_SCHEMA,
    outputSchema: IMPORT_STATUS_OUTPUT_SCHEMA,
    annotations: { readOnlyHint: true },
    enabled: ready,
    async execute() {
      // HARD RULE: not-ready first (also enforced inside controller.webmcp)
      return controller.webmcp.getImportStatus();
    },
  });

  return null;
}
