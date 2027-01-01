// src/core/controller.test.ts
// Headless tests for the app controller - exercised entirely through its
// interface with an in-memory fake storage (no IndexedDB, no React).

import { describe, expect, it, vi } from "vite-plus/test";
import { createAppController, type AppController, type ControllerDeps } from "./controller";
import { emptyFinancialData } from "./storage";
import type { Asset, FinancialData } from "./types";

function makeFakeStorage(initialData: FinancialData | null = null) {
  const state = { unlocked: false, saved: [] as FinancialData[], wiped: 0, locked: 0 };
  const storage = {
    exists: vi.fn(async () => initialData !== null),
    unlock: vi.fn(async (pw: string) => {
      if (pw !== "right-password") throw new Error("WRONG_PASSWORD");
      state.unlocked = true;
    }),
    lock: vi.fn(() => {
      state.unlocked = false;
      state.locked++;
    }),
    load: vi.fn(async () => (state.unlocked ? initialData : null)),
    save: vi.fn(async (data: FinancialData) => {
      state.saved.push(data);
    }),
    wipe: vi.fn(async () => {
      state.wiped++;
      state.unlocked = false;
    }),
    changePassword: vi.fn(async (oldPw: string) => {
      if (oldPw !== "right-password") throw new Error("WRONG_PASSWORD");
    }),
    buildExportPayload: vi.fn(async (data: FinancialData) => ({ version: "1.1", data })),
  };
  return { storage, state };
}

function makeDeps(data: FinancialData | null = null) {
  const fake = makeFakeStorage(data);
  const decodeExportPayload = vi.fn(async (raw: unknown) => raw as Partial<FinancialData>);
  const deps: ControllerDeps = {
    storage: fake.storage,
    decodeExportPayload,
  };
  return { ...fake, deps, decodeExportPayload };
}

const sampleAsset: Asset = {
  id: "a1",
  name: "Cash",
  type: "cash",
  value: 100,
  createdAt: "2026-01-01T00:00:00.000Z",
};

/** Wait for the constructor's async init() to settle into a screen. */
async function readyController(deps: ControllerDeps): Promise<AppController> {
  const c = createAppController(deps);
  await vi.waitFor(() => {
    if (c.getSnapshot().screen === "loading") throw new Error("still loading");
  });
  return c;
}

async function unlockedController(): Promise<{
  c: AppController;
  deps: ReturnType<typeof makeDeps>;
}> {
  const data = emptyFinancialData();
  data.profile = { name: "Test" };
  const fake = makeDeps(data);
  const c = await readyController(fake.deps);
  await c.session.unlock("right-password");
  return { c, deps: fake };
}

describe("AppController - session", () => {
  it("init shows unlock when a vault exists", async () => {
    const fake = makeDeps(emptyFinancialData());
    const c = await readyController(fake.deps);
    expect(c.getSnapshot().screen).toBe("unlock");
  });

  it("init shows setup when no vault exists", async () => {
    const fake = makeDeps(null);
    const c = await readyController(fake.deps);
    expect(c.getSnapshot().screen).toBe("setup");
  });

  it("unlock adopts data and derives statement/history/aiConfigured", async () => {
    const { c } = await unlockedController();
    const snap = c.getSnapshot();
    expect(snap.screen).toBe("ready");
    expect(snap.data?.profile?.name).toBe("Test");
    expect(snap.statement).not.toBeNull();
    expect(Array.isArray(snap.history)).toBe(true);
    expect(snap.aiConfigured).toBe(false);
  });

  it("wrong password re-locks the vault and stays unlocked-screen", async () => {
    const fake = makeDeps(emptyFinancialData());
    const c = await readyController(fake.deps);
    await expect(c.session.unlock("nope")).rejects.toThrow("WRONG_PASSWORD");
    expect(fake.storage.lock).toHaveBeenCalled();
    expect(c.getSnapshot().screen).toBe("unlock");
    expect(c.getSnapshot().data).toBeNull();
  });

  it("lock clears data and shows a toast", async () => {
    const { c } = await unlockedController();
    c.session.handleLock();
    const snap = c.getSnapshot();
    expect(snap.screen).toBe("unlock");
    expect(snap.data).toBeNull();
    expect(snap.statement).toBeNull();
    expect(snap.toast).toBe("Locked. Your vault is encrypted.");
  });
});

describe("AppController - finance", () => {
  it("addAsset commits, derives, and persists through the save queue", async () => {
    const { c, deps } = await unlockedController();
    await c.finance.addAsset(sampleAsset);
    const snap = c.getSnapshot();
    expect(snap.data?.ledger.entries.length).toBeGreaterThan(0);
    expect(snap.data?.networthHistory.length).toBeGreaterThan(0);
    expect(deps.storage.save).toHaveBeenCalledTimes(1);
  });

  it("consecutive commits compose against the latest state", async () => {
    const { c, deps } = await unlockedController();
    await c.finance.addAsset(sampleAsset);
    await c.finance.addAsset({ ...sampleAsset, id: "a2", name: "Gold" });
    expect(c.getSnapshot().data?.ledger.entries).toHaveLength(2);
    expect(deps.storage.save).toHaveBeenCalledTimes(2);
  });

  it("save failure surfaces a toast but keeps the change in memory", async () => {
    const { c, deps } = await unlockedController();
    deps.storage.save.mockRejectedValueOnce(new Error("disk full"));
    await c.finance.addAsset(sampleAsset);
    expect(c.getSnapshot().data?.ledger.entries.length).toBeGreaterThan(0);
    expect(c.getSnapshot().toast).toBe("Could not save - your change is local only.");
  });

  it("importData decodes, normalizes, and replaces the data", async () => {
    const { c, deps } = await unlockedController();
    const incoming = emptyFinancialData();
    deps.decodeExportPayload.mockResolvedValueOnce(incoming as Partial<FinancialData>);
    await c.finance.importData(incoming, "right-password");
    expect(deps.decodeExportPayload).toHaveBeenCalledWith(incoming, "right-password");
    expect(c.getSnapshot().data?.ledger).toBeDefined();
    expect(c.getSnapshot().data?.profile?.name).toBe(""); // normalized defaults
  });

  it("wrong old password during change is mapped to a friendly error", async () => {
    const { c } = await unlockedController();
    await expect(c.finance.handleChangePassword("bad", "NewPass1234")).rejects.toThrow(
      "Current password is wrong.",
    );
  });
});

describe("AppController - subscription + sheets + toast", () => {
  it("notifies subscribers on state change and stops after unsubscribe", async () => {
    const { c } = await unlockedController();
    const listener = vi.fn();
    const unsubscribe = c.subscribe(listener);
    c.sheets.openAssetSheet();
    expect(listener).toHaveBeenCalled();
    unsubscribe();
    c.sheets.closeAssetSheet();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("sheet open/save flow mutates finance and toasts", async () => {
    const { c } = await unlockedController();
    c.sheets.openAssetSheet();
    expect(c.getSnapshot().sheets.asset.open).toBe(true);
    c.sheets.handleAssetSave(sampleAsset);
    expect(c.getSnapshot().data?.ledger.entries.length).toBeGreaterThan(0);
    expect(c.getSnapshot().toast).toBe("Asset saved.");
    expect(c.getSnapshot().sheets.asset.open).toBe(true); // close is a separate action
  });

  it("toast clears itself after the timeout", async () => {
    vi.useFakeTimers();
    try {
      const { c } = await unlockedController();
      c.showToast("hello");
      expect(c.getSnapshot().toast).toBe("hello");
      vi.advanceTimersByTime(2500);
      expect(c.getSnapshot().toast).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("AppController - coach + importExport + settings guards", () => {
  it("localAnswer answers offline from the knowledge base", async () => {
    const { c } = await unlockedController();
    const answer = c.coach.localAnswer("What is net worth?");
    expect(typeof answer).toBe("string");
    expect(answer.length).toBeGreaterThan(0);
  });

  it("ask throws when there is no data", async () => {
    const fake = makeDeps(null);
    const c = await readyController(fake.deps);
    expect(() => c.coach.ask({ history: [], question: "hi" })).toThrow("no data");
  });

  it("analyzeStatement throws when no AI provider is configured", async () => {
    const { c } = await unlockedController();
    expect(() =>
      c.importExport.analyzeStatement({ file: new File([], "x.pdf"), password: "" }),
    ).toThrow("AI is unverified. Test an AI provider in Settings first.");
  });

  it("buildExport delegates to storage with the current data", async () => {
    const { c, deps } = await unlockedController();
    const payload = await c.importExport.buildExport();
    expect(payload).toHaveProperty("version", "1.1");
    expect(deps.storage.buildExportPayload).toHaveBeenCalledWith(c.getSnapshot().data);
  });
});
