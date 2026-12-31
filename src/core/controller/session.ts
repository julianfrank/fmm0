import { emptyFinancialData, normalizeData } from "../storage";
import type { FinancialData } from "../types";
import type { ControllerStore } from "./store";
import { resetAiVerification } from "../ai/verification";

export function createSessionActions(store: ControllerStore) {
  return {
    /** First run: create the vault, save initial data, unlock the app. */
    async setup(password: string, name: string): Promise<void> {
      const storage = store.deps.storage;
      await storage.wipe(); // new user: no leftover session or OpenRouter key
      resetAiVerification();
      await storage.unlock(password);

      const data = emptyFinancialData();
      data.profile = { name: name.trim() || "Friend" };
      await storage.save(data);

      store.adoptData(data, "ready");
    },

    /**
     * First run: create the vault from an exported FMM JSON backup.
     * The export password becomes the vault password on this device.
     */
    async setupFromImport(raw: unknown, password: string): Promise<void> {
      const storage = store.deps.storage;
      const decoded = await store.deps.decodeExportPayload(raw, password);
      const normalized = normalizeData(decoded as Partial<FinancialData>);

      await storage.wipe(); // new user: no leftover session or OpenRouter key
      resetAiVerification();
      await storage.unlock(password);
      await storage.save(normalized);

      store.adoptData(normalized, "ready");
    },

    /** Unlock with the existing password; throws WRONG_PASSWORD / NO_DATA. */
    async unlock(password: string): Promise<void> {
      const storage = store.deps.storage;
      try {
        await storage.unlock(password);
        const data = await storage.load();
        if (!data) throw new Error("NO_DATA");
        store.adoptData(data, "ready");
      } catch (err) {
        storage.lock();
        throw err;
      }
    },

    /** Adopt externally-provided data (used by auth screens / imports). */
    handleAuthenticated(data: FinancialData): void {
      store.adoptData(data, "ready");
    },

    handleLock(): void {
      store.deps.storage.lock();
      store.adoptData(null, "unlock");
      store.showToast("Locked. Your vault is encrypted.");
    },

    async handleEraseAll(): Promise<void> {
      try {
        await store.deps.storage.wipe();
        resetAiVerification();
        store.adoptData(null, "setup");
        store.showToast("All data erased.");
      } catch {
        store.showToast("Could not erase data — try again.");
      }
    },
  };
}
