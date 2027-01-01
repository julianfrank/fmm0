import { todayISO } from "../format";
import { deriveAssets, deriveExpenses } from "../ledger-views";
import type { Asset, AssetType, Expense, ExpenseCategory, FinancialData } from "../types";
import type { ControllerStore } from "./store";

type ItemType = "asset" | "expense";

const ASSET_TYPES = new Set<AssetType>([
  "cash",
  "savings",
  "investments",
  "gold",
  "electronics",
  "vehicle",
  "land",
  "building",
  "other",
]);

const EXPENSE_CATEGORIES = new Set<ExpenseCategory>([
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
]);

function fail(code: string, message: string): never {
  const err = new Error(message) as Error & { code?: string };
  err.code = code;
  throw err;
}

function ensureReady(store: ControllerStore): FinancialData {
  const snap = store.getSnapshot();
  if (snap.screen !== "ready" || !snap.data) {
    fail("not_ready", "Vault is locked or not ready. Unlock the app first.");
  }
  return snap.data;
}

function asItemType(value: unknown): ItemType {
  if (value === "asset" || value === "expense") return value;
  fail("invalid_input", "item_type must be 'asset' or 'expense'.");
}

function asString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim();
  return v ? v : null;
}

function asAmount(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    fail("invalid_input", `${field} must be a non-negative number in INR.`);
  }
  return Math.round(value * 100) / 100;
}

function resolveDate(input: unknown): string {
  const raw = asString(input);
  if (!raw) fail("missing_fields", "date is required for an expense.");
  const lower = raw.toLowerCase();
  if (lower === "today") return todayISO();
  if (lower === "yesterday") {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().slice(0, 10);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  // Accept ISO datetime prefix
  if (/^\d{4}-\d{2}-\d{2}T/.test(raw)) return raw.slice(0, 10);
  fail("invalid_input", `Could not understand date "${raw}". Use YYYY-MM-DD or "today".`);
}

function cleanAsset(a: Asset) {
  return {
    id: a.id,
    name: a.name,
    type: a.type,
    value: a.value,
    note: a.note ?? null,
  };
}

function cleanExpense(e: Expense) {
  return {
    id: e.id,
    description: e.description,
    category: e.category,
    amount: e.amount,
    date: e.date,
    note: null as string | null,
  };
}

export function createWebMcpActions(
  store: ControllerStore,
  finance: {
    addAsset(a: Asset): Promise<void>;
    updateAsset(a: Asset): Promise<void>;
    deleteAsset(id: string): Promise<void>;
    addExpense(e: Expense): Promise<void>;
    updateExpense(e: Expense): Promise<void>;
    deleteExpense(id: string): Promise<void>;
  },
  coach: { ask(request: { history: never[]; question: string }): Promise<{ text: string }> },
  session: { handleLock(): void },
) {
  return {
    status() {
      const snap = store.getSnapshot();
      return {
        ready: snap.screen === "ready" && !!snap.data,
        screen: snap.screen,
      };
    },

    listMoneyItems(input: {
      item_type: ItemType;
      category?: ExpenseCategory;
      asset_type?: AssetType;
      date_from?: string;
      date_to?: string;
      page?: number;
      page_size?: number;
    }) {
      const data = ensureReady(store); // HARD RULE: not-ready first
      const itemType = asItemType(input.item_type);
      const page = Math.max(1, Math.floor(input.page ?? 1));
      const pageSize = Math.min(20, Math.max(1, Math.floor(input.page_size ?? 20)));

      if (itemType === "asset") {
        let items = deriveAssets(data);
        if (input.asset_type) {
          if (!ASSET_TYPES.has(input.asset_type))
            fail("invalid_input", "Invalid asset_type filter.");
          items = items.filter((a) => a.type === input.asset_type);
        }
        const totalCount = items.length;
        const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
        const start = (page - 1) * pageSize;
        const pageItems = items.slice(start, start + pageSize).map(cleanAsset);
        return {
          item_type: "asset" as const,
          page,
          page_size: pageSize,
          total_count: totalCount,
          total_pages: totalCount === 0 ? 0 : totalPages,
          items: pageItems,
          ...(totalCount === 0
            ? { hint: "No matching assets. Try removing a filter or add an asset." }
            : {}),
        };
      }

      let items = deriveExpenses(data);
      if (input.category) {
        if (!EXPENSE_CATEGORIES.has(input.category))
          fail("invalid_input", "Invalid category filter.");
        items = items.filter((e) => e.category === input.category);
      }
      if (input.date_from) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date_from))
          fail("invalid_input", "date_from must be YYYY-MM-DD.");
        items = items.filter((e) => e.date >= input.date_from!);
      }
      if (input.date_to) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date_to))
          fail("invalid_input", "date_to must be YYYY-MM-DD.");
        items = items.filter((e) => e.date <= input.date_to!);
      }
      items.sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id));
      const totalCount = items.length;
      const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
      const start = (page - 1) * pageSize;
      const pageItems = items.slice(start, start + pageSize).map(cleanExpense);
      return {
        item_type: "expense" as const,
        page,
        page_size: pageSize,
        total_count: totalCount,
        total_pages: totalCount === 0 ? 0 : totalPages,
        items: pageItems,
        ...(totalCount === 0
          ? { hint: "No matching expenses. Try a wider date range or remove a filter." }
          : {}),
      };
    },

    async addMoneyItem(input: {
      item_type: ItemType;
      name?: string;
      asset_type?: AssetType;
      value?: number;
      note?: string;
      amount?: number;
      category?: ExpenseCategory;
      description?: string;
      date?: string;
    }) {
      ensureReady(store); // HARD RULE: not-ready first
      const itemType = asItemType(input.item_type);

      if (itemType === "asset") {
        const name = asString(input.name);
        const assetType = input.asset_type;
        const value = input.value;
        const missing: string[] = [];
        if (!name) missing.push("name");
        if (!assetType) missing.push("asset_type");
        if (typeof value !== "number") missing.push("value");
        if (missing.length)
          fail("missing_fields", `Missing required fields: ${missing.join(", ")}.`);
        if (!ASSET_TYPES.has(assetType!)) fail("invalid_input", "Invalid asset_type.");
        const asset: Asset = {
          id: crypto.randomUUID ? crypto.randomUUID() : `a_${Date.now()}`,
          name: name!,
          type: assetType!,
          value: asAmount(value, "value"),
          note: asString(input.note) ?? undefined,
          createdAt: new Date().toISOString(),
        };
        await finance.addAsset(asset);
        return { ok: true, item_type: "asset" as const, item: cleanAsset(asset) };
      }

      const missing: string[] = [];
      const description = asString(input.description);
      const category = input.category;
      const amount = input.amount;
      const date = input.date;
      if (typeof amount !== "number") missing.push("amount");
      if (!category) missing.push("category");
      if (!description) missing.push("description");
      if (!date) missing.push("date");
      if (missing.length) fail("missing_fields", `Missing required fields: ${missing.join(", ")}.`);
      if (!EXPENSE_CATEGORIES.has(category!)) fail("invalid_input", "Invalid category.");
      const expense: Expense = {
        id: crypto.randomUUID ? crypto.randomUUID() : `e_${Date.now()}`,
        category: category!,
        amount: asAmount(amount, "amount"),
        description: description!,
        date: resolveDate(date),
        createdAt: new Date().toISOString(),
      };
      await finance.addExpense(expense);
      return { ok: true, item_type: "expense" as const, item: cleanExpense(expense) };
    },

    async updateMoneyItem(input: {
      item_type: ItemType;
      id: string;
      name?: string;
      asset_type?: AssetType;
      value?: number;
      note?: string;
      amount?: number;
      category?: ExpenseCategory;
      description?: string;
      date?: string;
    }) {
      const data = ensureReady(store); // HARD RULE: not-ready first
      const itemType = asItemType(input.item_type);
      const id = asString(input.id);
      if (!id) fail("missing_fields", "Missing required fields: id.");

      if (itemType === "asset") {
        const existing = deriveAssets(data).find((a) => a.id === id);
        if (!existing)
          fail(
            "not_found",
            `Asset not found for id '${id}'. List assets first and use an id from the results.`,
          );
        const next: Asset = {
          ...existing,
          name: asString(input.name) ?? existing.name,
          type:
            input.asset_type && ASSET_TYPES.has(input.asset_type)
              ? input.asset_type
              : existing.type,
          value: typeof input.value === "number" ? asAmount(input.value, "value") : existing.value,
          note:
            typeof input.note === "string" ? (asString(input.note) ?? undefined) : existing.note,
        };
        await finance.updateAsset(next);
        return { ok: true, item_type: "asset" as const, item: cleanAsset(next) };
      }

      const existing = deriveExpenses(data).find((e) => e.id === id);
      if (!existing)
        fail(
          "not_found",
          `Expense not found for id '${id}'. List expenses first and use an id from the results.`,
        );
      const next: Expense = {
        ...existing,
        description: asString(input.description) ?? existing.description,
        category:
          input.category && EXPENSE_CATEGORIES.has(input.category)
            ? input.category
            : existing.category,
        amount:
          typeof input.amount === "number" ? asAmount(input.amount, "amount") : existing.amount,
        date: input.date ? resolveDate(input.date) : existing.date,
      };
      await finance.updateExpense(next);
      return { ok: true, item_type: "expense" as const, item: cleanExpense(next) };
    },

    async deleteMoneyItem(input: { item_type: ItemType; id: string }) {
      const data = ensureReady(store); // HARD RULE: not-ready first
      const itemType = asItemType(input.item_type);
      const id = asString(input.id);
      if (!id) fail("missing_fields", "Missing required fields: id.");

      if (itemType === "asset") {
        const existing = deriveAssets(data).find((a) => a.id === id);
        if (!existing)
          fail(
            "not_found",
            `Asset not found for id '${id}'. List assets first and use an id from the results.`,
          );
        await finance.deleteAsset(id);
        return { ok: true, item_type: "asset" as const, deleted_id: id };
      }

      const existing = deriveExpenses(data).find((e) => e.id === id);
      if (!existing)
        fail(
          "not_found",
          `Expense not found for id '${id}'. List expenses first and use an id from the results.`,
        );
      await finance.deleteExpense(id);
      return { ok: true, item_type: "expense" as const, deleted_id: id };
    },

    getMoneySummary() {
      ensureReady(store); // HARD RULE: not-ready first
      const snap = store.getSnapshot();
      const data = snap.data!;
      const s = snap.statement;
      return {
        month: s?.month ?? todayISO().slice(0, 7),
        assets_total: s?.totalAssets ?? 0,
        expenses_total: s?.spentThisMonth ?? 0,
        net_worth: s?.networth ?? 0,
        asset_count: deriveAssets(data).length,
        expense_count: deriveExpenses(data).length,
        currency: "INR",
      };
    },

    getNetWorthHistory(input: { limit?: number } = {}) {
      ensureReady(store); // HARD RULE: not-ready first
      const snap = store.getSnapshot();
      const rawLimit = input.limit;
      const limit = Math.min(
        24,
        Math.max(
          1,
          Math.floor(typeof rawLimit === "number" && Number.isFinite(rawLimit) ? rawLimit : 12),
        ),
      );
      const items = (snap.history || []).slice(-limit).map((h) => ({
        month: h.month,
        net_worth: h.networth,
        assets_total: h.totalAssets,
        expenses_total: h.totalExpenses,
      }));
      return {
        currency: "INR",
        total_count: items.length,
        items,
        ...(items.length === 0 ? { hint: "No history yet. Add assets or expenses first." } : {}),
      };
    },

    async askMoneyCoach(input: { question: string }) {
      ensureReady(store); // HARD RULE: not-ready first
      const question = asString(input.question);
      if (!question) fail("missing_fields", "Missing required fields: question.");
      try {
        const result = await coach.ask({ history: [], question } as any);
        return {
          question,
          answer: result.text,
          disclaimer: "Educational info only, not financial advice.",
        };
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        // Don't leak secrets/stack; give actionable message.
        fail("coach_unavailable", `Coach is unavailable right now. ${msg}`.slice(0, 200));
      }
    },

    getAppStatus() {
      ensureReady(store); // HARD RULE: not-ready first
      const snap = store.getSnapshot();
      const data = snap.data!;
      return {
        ready: true,
        screen: snap.screen,
        profile_name: data.profile?.name ?? null,
        ai_configured: snap.aiConfigured,
        asset_count: deriveAssets(data).length,
        expense_count: deriveExpenses(data).length,
        currency: "INR",
      };
    },

    async renameProfile(input: { name: string }) {
      ensureReady(store); // HARD RULE: not-ready first
      const name = asString(input.name);
      if (!name) fail("missing_fields", "Missing required fields: name.");
      await store.commit((d) => ({ ...d, profile: { name } }));
      store.showToast("Profile updated.");
      return { ok: true, profile_name: name };
    },

    lockVault(input: { confirm: boolean }) {
      ensureReady(store); // HARD RULE: not-ready first
      if (input?.confirm !== true) {
        fail(
          "confirmation_required",
          "Lock requires confirm=true after explicit user confirmation.",
        );
      }
      session.handleLock();
      return { ok: true, screen: "unlock" as const };
    },

    getImportStatus() {
      ensureReady(store); // HARD RULE: not-ready first
      const snap = store.getSnapshot();
      const aiConfigured = !!snap.aiConfigured;
      return {
        ready: true,
        ai_configured: aiConfigured,
        can_analyze: aiConfigured,
        reason: aiConfigured
          ? "AI is configured. You can import a PDF statement from the Import screen."
          : "AI is unverified. Test an AI provider in Settings first.",
        currency: "INR",
      };
    },
  };
}
