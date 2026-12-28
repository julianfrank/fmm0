// src/utils/storage.ts
// Encrypted persistence: IndexedDB + AES-GCM (via Web Crypto)

import { deriveKey, encryptJSON, decryptJSON } from "./crypto";
import { db } from "./db";
import type { FinancialData } from "../types";
import { ensureMembersFromData } from "./members";

const STORAGE_KEY = "fmm0_financial_data";

// Fixed public salt per AGENTS.md (secrecy comes from the password)
const SALT = new TextEncoder().encode("fmm0-public-salt-2026");

export function emptyFinancialData(): FinancialData {
  return {
    assets: [],
    expenses: [],
    networthHistory: [],
    extracts: [],
    goals: [],
    budgetLines: [],
    members: [],
    orKey: null,
    profile: { name: "" },
    orModel: null,
    primaryProvider: null,
  };
}

// Make older saved blobs safe to use with the current data model.
export function normalizeData(d: Partial<FinancialData> | null | undefined): FinancialData {
  const base = emptyFinancialData();
  if (!d) return base;
  const normalized: FinancialData = {
    ...base,
    ...d,
    assets: Array.isArray(d.assets) ? d.assets : [],
    expenses: Array.isArray(d.expenses) ? d.expenses : [],
    networthHistory: Array.isArray(d.networthHistory) ? d.networthHistory : [],
    extracts: Array.isArray(d.extracts) ? d.extracts : [],
    goals: Array.isArray(d.goals) ? d.goals : [],
    budgetLines: Array.isArray(d.budgetLines) ? d.budgetLines : [],
    members: Array.isArray((d as any).members) ? (d as any).members : [],
    orKey: d.orKey ?? null,
    profile: d.profile ?? { name: "" },
    orModel: d.orModel ?? null,
    primaryProvider: d.primaryProvider ?? null,
  };
  return ensureMembersFromData(normalized);
}

class Storage {
  private key: CryptoKey | null = null;

  get isUnlocked(): boolean {
    return this.key !== null;
  }

  // Derive the AES key from the password; does NOT verify correctness yet.
  async unlock(password: string): Promise<void> {
    this.key = await deriveKey(password, SALT);
  }

  lock(): void {
    this.key = null;
  }

  // Returns null if no data has ever been saved.
  // Throws if the password is wrong (decryption failure).
  async load(): Promise<FinancialData | null> {
    if (!this.key) throw new Error("Storage is locked");
    const raw = await db.load(STORAGE_KEY);
    if (!raw) return null;
    const bytes = new Uint8Array(raw);
    try {
      return normalizeData(await decryptJSON<FinancialData>(bytes, this.key));
    } catch {
      throw new Error("WRONG_PASSWORD");
    }
  }

  async save(data: FinancialData): Promise<void> {
    if (!this.key) throw new Error("Storage is locked");
    const encrypted = await encryptJSON(data, this.key);
    await db.save(STORAGE_KEY, encrypted.buffer as ArrayBuffer);
  }

  // Change password: verify the old password, derive a new key from the new
  // password, and re-encrypt the whole dataset with it (per AGENTS.md).
  async changePassword(oldPassword: string, newPassword: string): Promise<void> {
    const previousKey = this.key;
    try {
      this.key = await deriveKey(oldPassword, SALT);
      const data = await this.load(); // throws WRONG_PASSWORD on bad old password
      this.key = await deriveKey(newPassword, SALT);
      await this.save(data ?? emptyFinancialData());
    } catch (err) {
      this.key = previousKey;
      throw err;
    }
  }

  async wipe(): Promise<void> {
    await db.clear();
    this.key = null;
  }

  // Whether any encrypted blob exists (i.e. a user has set up before)
  async exists(): Promise<boolean> {
    const raw = await db.load(STORAGE_KEY);
    return raw !== null;
  }
}

export const storage = new Storage();
