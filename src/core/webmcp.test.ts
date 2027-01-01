import { describe, expect, it, vi } from "vite-plus/test";
import { createAppController, type ControllerDeps } from "./controller";
import { emptyFinancialData } from "./storage";
import type { FinancialData } from "./types";

function makeDeps(data: FinancialData | null = null) {
  const storage = {
    exists: vi.fn(async () => data !== null),
    unlock: vi.fn(async (pw: string) => {
      if (pw !== "right-password") throw new Error("WRONG_PASSWORD");
    }),
    lock: vi.fn(),
    load: vi.fn(async () => data),
    save: vi.fn(async () => {}),
    wipe: vi.fn(async () => {}),
    changePassword: vi.fn(async () => {}),
    buildExportPayload: vi.fn(async (d: FinancialData) => ({ version: "1.1", data: d })),
  };
  const deps: ControllerDeps = {
    storage,
    decodeExportPayload: vi.fn(async (r: unknown) => r as Partial<FinancialData>),
  };
  return { deps, storage };
}

async function ready() {
  const d = emptyFinancialData();
  d.profile = { name: "Test" };
  const { deps } = makeDeps(d);
  const c = createAppController(deps);
  await vi.waitFor(() => {
    if (c.getSnapshot().screen === "loading") throw new Error("loading");
  });
  await c.session.unlock("right-password");
  return c;
}

describe("webmcp actions", () => {
  it("blocks when not ready (not-ready-first)", async () => {
    const { deps } = makeDeps(emptyFinancialData());
    const c = createAppController(deps);
    await vi.waitFor(() => {
      if (c.getSnapshot().screen === "loading") throw new Error("loading");
    });
    // screen is unlock (not ready)
    expect(() => c.webmcp.listMoneyItems({ item_type: "asset" })).toThrow(/locked or not ready/);
    await expect(
      c.webmcp.addMoneyItem({ item_type: "asset", name: "Cash", asset_type: "cash", value: 1 }),
    ).rejects.toThrow(/locked or not ready/);
  });

  it("lists, adds, updates, deletes expense", async () => {
    const c = await ready();
    const added = await c.webmcp.addMoneyItem({
      item_type: "expense",
      amount: 500,
      category: "food",
      description: "Lunch",
      date: "today",
    });
    expect(added.ok).toBe(true);
    expect(added.item_type).toBe("expense");
    const id = (added as any).item.id;

    const listed = c.webmcp.listMoneyItems({ item_type: "expense" });
    expect(listed.total_count).toBe(1);
    expect((listed.items[0] as any).description).toBe("Lunch");

    const updated = await c.webmcp.updateMoneyItem({
      item_type: "expense",
      id,
      description: "Lunch updated",
      amount: 600,
    });
    expect((updated as any).item.description).toBe("Lunch updated");
    expect((updated as any).item.amount).toBe(600);

    const deleted = await c.webmcp.deleteMoneyItem({ item_type: "expense", id });
    expect(deleted).toEqual({ ok: true, item_type: "expense", deleted_id: id });
    expect(c.webmcp.listMoneyItems({ item_type: "expense" }).total_count).toBe(0);
  });

  it("returns actionable not_found", async () => {
    const c = await ready();
    await expect(c.webmcp.deleteMoneyItem({ item_type: "expense", id: "nope" })).rejects.toThrow(
      /List expenses first/,
    );
  });

  it("summary/history are read-only and not-ready-first", async () => {
    const { deps } = makeDeps(emptyFinancialData());
    const c = createAppController(deps);
    await vi.waitFor(() => {
      if (c.getSnapshot().screen === "loading") throw new Error("loading");
    });
    expect(() => c.webmcp.getMoneySummary()).toThrow(/locked or not ready/);
    expect(() => c.webmcp.getNetWorthHistory({ limit: 3 })).toThrow(/locked or not ready/);

    const r = await ready();
    const summary = r.webmcp.getMoneySummary();
    expect(summary.currency).toBe("INR");
    expect(summary.asset_count).toBe(0);
    expect(summary.expense_count).toBe(0);

    const history = r.webmcp.getNetWorthHistory({ limit: 3 });
    expect(history.currency).toBe("INR");
    expect(Array.isArray(history.items)).toBe(true);
  });

  it("coach requires question and enforces not-ready-first", async () => {
    const { deps } = makeDeps(emptyFinancialData());
    const c = createAppController(deps);
    await vi.waitFor(() => {
      if (c.getSnapshot().screen === "loading") throw new Error("loading");
    });
    await expect(c.webmcp.askMoneyCoach({ question: "hi" } as any)).rejects.toThrow(
      /locked or not ready/,
    );

    const r = await ready();
    await expect(r.webmcp.askMoneyCoach({ question: "" } as any)).rejects.toThrow(
      /Missing required fields: question/,
    );
  });

  it("status/rename/lock enforce not-ready-first and confirmation", async () => {
    const { deps } = makeDeps(emptyFinancialData());
    const c = createAppController(deps);
    await vi.waitFor(() => {
      if (c.getSnapshot().screen === "loading") throw new Error("loading");
    });
    expect(() => c.webmcp.getAppStatus()).toThrow(/locked or not ready/);
    await expect(c.webmcp.renameProfile({ name: "Jules" })).rejects.toThrow(/locked or not ready/);
    expect(() => c.webmcp.lockVault({ confirm: true })).toThrow(/locked or not ready/);

    const r = await ready();
    expect(r.webmcp.getAppStatus().profile_name).toBe("Test");
    const renamed = await r.webmcp.renameProfile({ name: "Jules" });
    expect(renamed.profile_name).toBe("Jules");
    expect(() => r.webmcp.lockVault({ confirm: false } as any)).toThrow(/confirm=true/);
    const locked = r.webmcp.lockVault({ confirm: true });
    expect(locked).toEqual({ ok: true, screen: "unlock" });
    expect(r.getSnapshot().screen).toBe("unlock");
  });

  it("import status is read-only and not-ready-first", async () => {
    const { deps } = makeDeps(emptyFinancialData());
    const c = createAppController(deps);
    await vi.waitFor(() => {
      if (c.getSnapshot().screen === "loading") throw new Error("loading");
    });
    expect(() => c.webmcp.getImportStatus()).toThrow(/locked or not ready/);

    const r = await ready();
    const status = r.webmcp.getImportStatus();
    expect(status.ready).toBe(true);
    expect(typeof status.can_analyze).toBe("boolean");
    expect(status.reason.length).toBeGreaterThan(0);
  });
});
