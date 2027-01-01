export const WEBMCP_TOOL_SCHEMAS = [
  {
    name: "list_money_items",
    description:
      "Lists saved money items with totals and ids. Use when the user wants to see assets, expenses, or a filtered subset before adding, updating, or deleting.",
    inputSchema: {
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
    },
  },
  {
    name: "add_money_item",
    description:
      "Adds a new asset or expense to the vault. Use when the user clearly provides the details for a money item to record.",
    inputSchema: {
      type: "object",
      properties: {
        item_type: { type: "string", enum: ["asset", "expense"] },
        name: { type: "string" },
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
        },
        value: { type: "number" },
        note: { type: "string" },
        amount: { type: "number" },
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
        },
        description: { type: "string" },
        date: { type: "string" },
      },
      required: ["item_type"],
    },
  },
  {
    name: "update_money_item",
    description:
      "Updates an existing asset or expense by id. Use when the user asks to change a specific saved money item after it has been identified.",
    inputSchema: {
      type: "object",
      properties: {
        item_type: { type: "string", enum: ["asset", "expense"] },
        id: { type: "string" },
        name: { type: "string" },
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
        },
        value: { type: "number" },
        note: { type: "string" },
        amount: { type: "number" },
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
        },
        description: { type: "string" },
        date: { type: "string" },
      },
      required: ["item_type", "id"],
    },
  },
  {
    name: "delete_money_item",
    description:
      "Deletes an existing asset or expense by id. Use only when the user explicitly confirms deleting a specific identified money item.",
    inputSchema: {
      type: "object",
      properties: {
        item_type: { type: "string", enum: ["asset", "expense"] },
        id: { type: "string" },
      },
      required: ["item_type", "id"],
    },
  },
  {
    name: "get_money_summary",
    description:
      "Gets the current monthly money summary with totals and counts. Use when the user asks about net worth, totals, or overall money status.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "get_net_worth_history",
    description:
      "Gets recent monthly net worth history. Use when the user asks how net worth changed over time or wants past months.",
    inputSchema: {
      type: "object",
      properties: {
        limit: { type: "integer", description: "Number of recent months to return (1-24)." },
      },
    },
  },
  {
    name: "ask_money_coach",
    description:
      "Answers a money or app question using Coach Kanaku. Use when the user asks for a definition, how-to, or money concept explanation.",
    inputSchema: {
      type: "object",
      properties: {
        question: { type: "string", description: "The user's money or app question." },
      },
      required: ["question"],
    },
  },
  {
    name: "get_app_status",
    description:
      "Gets safe app and vault status. Use when the user asks if they are unlocked, profile name, or AI setup status.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "rename_profile",
    description:
      "Renames the local profile display name. Use when the user clearly asks to change their profile name.",
    inputSchema: {
      type: "object",
      properties: { name: { type: "string", description: "New profile display name." } },
      required: ["name"],
    },
  },
  {
    name: "lock_vault",
    description:
      "Locks the vault and returns to unlock screen. Use only after the user explicitly confirms they want to lock now.",
    inputSchema: {
      type: "object",
      properties: {
        confirm: { type: "boolean", description: "Must be true after explicit user confirmation." },
      },
      required: ["confirm"],
    },
  },
  {
    name: "get_import_status",
    description:
      "Gets safe PDF import readiness status. Use when the user asks if they can import a statement or why import is unavailable.",
    inputSchema: { type: "object", properties: {} },
  },
] as const;
