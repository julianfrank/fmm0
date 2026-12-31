// src/utils/storage.ts
// Encrypted persistence: IndexedDB + AES-GCM (via Web Crypto)

import { deriveKey, encryptJSON, decryptJSON, bytesToBase64, base64ToBytes } from "./crypto";
import { db } from "./db";
import type { FinancialData } from "./types";
import { ensureMembersFromData } from "./members";

const STORAGE_KEY = "fmm0_financial_data";

// Fixed public salt per AGENTS.md (secrecy comes from the password)
const SALT = new TextEncoder().encode("fmm0-public-salt-2026");

// All user-data fields that get encrypted on export (keys stay plaintext in JSON)
export const EXPORT_DATA_KEYS = [
  "assets",
  "expenses",
  "networthHistory",
  "extracts",
  "goals",
  "budgetLines",
  "members",
  "profile",
  "orKey",
  "orModel",
  "primaryProvider",
] as const;

// Schema version tag - used by both encode and decode engines
export const SCHEMA_VERSION = "1.0";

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

function isLeafValue(value: unknown): boolean {
  return typeof value === "string" || typeof value === "number" || typeof value === "boolean";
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

  // Encrypt a single data value (JSON.stringify → AES-GCM) into an encoded string.
  async encryptValue(value: unknown): Promise<string> {
    if (!this.key) throw new Error("Storage is locked");
    const encrypted = await encryptJSON(value, this.key);
    return bytesToBase64(encrypted);
  }

  // Decrypt an encoded field back to its original value.
  async decryptValue<T>(encoded: string): Promise<T> {
    if (!this.key) throw new Error("Storage is locked");
    return this.decryptValueWithKey<T>(encoded, this.key);
  }

  // Decrypt an encoded field using an explicit key (password-gated import).
  async decryptValueWithKey<T>(encoded: string, key: CryptoKey): Promise<T> {
    const bytes = base64ToBytes(encoded);
    return decryptJSON<T>(bytes, key);
  }

  // Recursively encrypt leaf values (primitives) while preserving the structure.
  // Property names and nesting stay plaintext; only leaf values become ciphertext.
  async encryptStructure(value: unknown): Promise<unknown> {
    if (value === null || value === undefined) return value;
    if (isLeafValue(value)) {
      return this.encryptValue(value);
    }
    if (Array.isArray(value)) {
      const out: unknown[] = [];
      for (const item of value) out.push(await this.encryptStructure(item));
      return out;
    }
    if (typeof value === "object") {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
        out[k] = await this.encryptStructure(v);
      }
      return out;
    }
    return value;
  }

  // Recursively decrypt leaf values back to their original types.
  // Non-string leaves are rejected as plaintext.
  async decryptStructure(value: unknown, path: string): Promise<unknown> {
    if (!this.key) throw new Error("Storage is locked");
    return this.decryptStructureWithKey(value, path, this.key);
  }

  // Recursively decrypt leaf values using an explicit key (password-gated import).
  async decryptStructureWithKey(value: unknown, path: string, key: CryptoKey): Promise<unknown> {
    if (value === null || value === undefined) return value;
    if (typeof value === "string") {
      try {
        return await this.decryptValueWithKey(value, key);
      } catch {
        throw new Error(
          `Could not decrypt field "${path}". Check the import password, and make sure this is an encrypted FMM JSON export (plaintext is not accepted).`,
        );
      }
    }
    if (Array.isArray(value)) {
      const out: unknown[] = [];
      for (let i = 0; i < value.length; i++) {
        out.push(await this.decryptStructureWithKey(value[i], `${path}[${i}]`, key));
      }
      return out;
    }
    if (typeof value === "object") {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
        out[k] = await this.decryptStructureWithKey(v, `${path}.${k}`, key);
      }
      return out;
    }
    // numbers/booleans at leaf position: not encrypted → plaintext rejected
    throw new Error(
      `Export contains plaintext data for field "${path}"; only encrypted FMM JSON exports are accepted.`,
    );
  }

  // Build the export payload for SettingsTab.ExportCard: the full data structure is
  // preserved, with every leaf value encrypted (base64 AES-GCM); property names stay plaintext.
  async buildExportPayload(data: FinancialData): Promise<Record<string, unknown>> {
    const out: Record<string, unknown> = {};
    for (const key of EXPORT_DATA_KEYS) {
      const value = (data as unknown as Record<string, unknown>)[key];
      if (value === null || value === undefined) {
        out[key] = null;
        continue;
      }
      out[key] = await this.encryptStructure(value);
    }
    // Add schema version tag and export timestamp
    out.version = SCHEMA_VERSION;
    out.exportedAt = new Date().toISOString();
    return out;
  }

  // Whether any encrypted blob exists (i.e. a user has set up before)
  async exists(): Promise<boolean> {
    const raw = await db.load(STORAGE_KEY);
    return raw !== null;
  }
}

export const storage = new Storage();

// Decode an exported file: known data fields are structurally decrypted (leaf values only).
// Missing fields are left as-is. Returns partial decoded data (only present keys).
// Password is mandatory: the import payload is decrypted with the password-derived key.
export async function decodeExportPayload(
  raw: unknown,
  password: string,
): Promise<Partial<FinancialData>> {
  if (!password) {
    throw new Error("Password is required to import an FMM JSON file.");
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("Invalid export: expected a JSON object.");
  }

  const obj = raw as Record<string, unknown>;

  // Validate schema version tag (encode/decode engines must match)
  if ("version" in obj) {
    const version = obj.version;
    if (typeof version !== "string") {
      throw new Error(
        `Schema version mismatch: expected "${SCHEMA_VERSION}", got "${String(version)}".`,
      );
    }
    if (version !== SCHEMA_VERSION) {
      throw new Error(`Schema version mismatch: expected "${SCHEMA_VERSION}", got "${version}".`);
    }
  }

  const importKey = await deriveKey(password, SALT);
  const decoded: Partial<FinancialData> = {};
  for (const key of EXPORT_DATA_KEYS) {
    if (!(key in obj)) continue;
    const v = obj[key];
    if (v === null) {
      (decoded as Record<string, unknown>)[key] = null;
      continue;
    }
    (decoded as Record<string, unknown>)[key] = await storage.decryptStructureWithKey(
      v,
      key,
      importKey,
    );
  }
  return decoded;
}
