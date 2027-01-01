// src/utils/storage.ts
// Password-based encryption of the financial data using Web Crypto (PBKDF2 + AES-GCM).
import { decryptJSON, encryptJSON } from "./crypto";
import { db } from "./db";
import type { FinancialData } from "./types";
import { ensureMembersFromData } from "./members";
import { ensureLedgerBalanced, emptyLedger } from "./ledger";
import { isV11Data, migrateV1ToLedger } from "./ledger-migration";

const STORAGE_KEY = "fmm0_financial_data";
const SALT = new TextEncoder().encode("fmm0-public-salt-2026");

export const EXPORT_DATA_KEYS = [
  "ledger",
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

export const SCHEMA_VERSION = "1.1";

export function emptyFinancialData(): FinancialData {
  return {
    ledger: emptyLedger(),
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

export function normalizeData(d: Partial<FinancialData> | null | undefined): FinancialData {
  const base = emptyFinancialData();
  if (!d) return base;
  const migrated = migrateV1ToLedger(d as any);
  const normalized: FinancialData = {
    ...base,
    ...migrated,
    ledger: ensureLedgerBalanced(migrated.ledger ?? base.ledger),
    networthHistory: Array.isArray(migrated.networthHistory) ? migrated.networthHistory : [],
    extracts: Array.isArray(migrated.extracts) ? migrated.extracts : [],
    goals: Array.isArray(migrated.goals) ? migrated.goals : [],
    budgetLines: Array.isArray(migrated.budgetLines) ? migrated.budgetLines : [],
    members: Array.isArray((migrated as any).members) ? (migrated as any).members : [],
    orKey: (migrated as any).orKey ?? null,
    profile: migrated.profile ?? { name: "" },
    orModel: (migrated as any).orModel ?? null,
    primaryProvider: (migrated as any).primaryProvider ?? null,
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
  async unlock(password: string): Promise<void> {
    this.key = await deriveKey(password, SALT);
  }
  lock(): void {
    this.key = null;
  }

  async load(): Promise<FinancialData | null> {
    if (!this.key) throw new Error("Storage is locked");
    const raw = await db.load(STORAGE_KEY);
    if (!raw) return null;
    try {
      const bytes = new Uint8Array(raw);
      const decrypted = await decryptJSON<FinancialData>(bytes, this.key);
      return normalizeData(decrypted);
    } catch {
      throw new Error("WRONG_PASSWORD");
    }
  }

  async save(data: FinancialData): Promise<void> {
    if (!this.key) throw new Error("Storage is locked");
    const encrypted = await encryptJSON(data, this.key);
    await db.save(STORAGE_KEY, encrypted.buffer as ArrayBuffer);
  }

  async changePassword(oldPassword: string, newPassword: string): Promise<void> {
    const oldKey = await deriveKey(oldPassword, SALT);
    try {
      const raw = await db.load(STORAGE_KEY);
      if (!raw) throw new Error("NO_DATA");
      const bytes = new Uint8Array(raw);
      const data = await decryptJSON<FinancialData>(bytes, oldKey);
      const newKey = await deriveKey(newPassword, SALT);
      const encrypted = await encryptJSON(data, newKey);
      await db.save(STORAGE_KEY, encrypted.buffer as ArrayBuffer);
      this.key = newKey;
    } catch (err) {
      if (err instanceof Error && err.message === "NO_DATA") throw err;
      throw new Error("WRONG_PASSWORD");
    }
  }

  async wipe(): Promise<void> {
    await db.clear();
    this.key = null;
  }
  async encryptValue(value: unknown): Promise<string> {
    if (!this.key) throw new Error("Storage is locked");
    const encrypted = await encryptJSON(value, this.key);
    return bytesToBase64(encrypted);
  }
  async decryptValue<T>(encoded: string): Promise<T> {
    if (!this.key) throw new Error("Storage is locked");
    return this.decryptValueWithKey<T>(encoded, this.key);
  }
  async decryptValueWithKey<T>(encoded: string, key: CryptoKey): Promise<T> {
    const bytes = base64ToBytes(encoded);
    return decryptJSON<T>(bytes, key);
  }

  async encryptStructure(value: unknown): Promise<unknown> {
    if (!this.key) throw new Error("Storage is locked");
    if (value === null || value === undefined) return value;
    if (isLeafValue(value)) return this.encryptValue(value);
    if (Array.isArray(value)) {
      const out: unknown[] = [];
      for (const item of value) out.push(await this.encryptStructure(item));
      return out;
    }
    if (typeof value === "object") {
      const obj = value as Record<string, unknown>;
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(obj)) out[k] = await this.encryptStructure(v);
      return out;
    }
    return value;
  }
  async decryptStructure(value: unknown, path: string): Promise<unknown> {
    if (!this.key) throw new Error("Storage is locked");
    return this.decryptStructureWithKey(value, path, this.key);
  }
  async decryptStructureWithKey(value: unknown, path: string, key: CryptoKey): Promise<unknown> {
    if (value === null || value === undefined) return value;
    if (Array.isArray(value)) {
      const out: unknown[] = [];
      for (let i = 0; i < value.length; i++)
        out.push(await this.decryptStructureWithKey(value[i], `${path}[${i}]`, key));
      return out;
    }
    if (typeof value === "object") {
      const obj = value as Record<string, unknown>;
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(obj))
        out[k] = await this.decryptStructureWithKey(v, `${path}.${k}`, key);
      return out;
    }
    if (typeof value === "string") {
      try {
        return await this.decryptValueWithKey(value, key);
      } catch {
        throw new Error(`Invalid encrypted export: ${path} cannot be decrypted.`);
      }
    }
    throw new Error(`Invalid export: ${path} contains plaintext value. Expected encrypted string.`);
  }

  async buildExportPayload(data: FinancialData): Promise<Record<string, unknown>> {
    const out: Record<string, unknown> = {};
    const source = data as unknown as Record<string, unknown>;
    for (const key of EXPORT_DATA_KEYS) {
      const value = source[key];
      if (value === null || value === undefined) {
        out[key] = null;
        continue;
      }
      out[key] = await this.encryptStructure(value);
    }
    out.version = SCHEMA_VERSION;
    out.exportedAt = new Date().toISOString();
    return out;
  }
  async exists(): Promise<boolean> {
    const raw = await db.load(STORAGE_KEY);
    return raw !== null;
  }
}

export const storage = new Storage();

export async function decodeExportPayload(
  raw: unknown,
  password: string,
): Promise<Partial<FinancialData>> {
  if (!password) throw new Error("Password is required to import an FMM JSON file.");
  if (!raw || typeof raw !== "object" || Array.isArray(raw))
    throw new Error("Invalid export: expected a JSON object.");
  const obj = raw as Record<string, unknown>;
  if ("version" in obj) {
    const version = obj.version;
    if (version !== SCHEMA_VERSION) {
      throw new Error(
        `Schema version mismatch: expected "${SCHEMA_VERSION}", got "${String(version)}". v1 exports are not supported; export a new v1.1 file.`,
      );
    }
  } else {
    throw new Error(
      `Schema version mismatch: expected "${SCHEMA_VERSION}". v1/legacy exports are not supported.`,
    );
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
  if (!isV11Data(decoded)) throw new Error("Invalid v1.1 export: missing ledger.");
  return decoded;
}

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt as BufferSource, iterations: 100_000, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}
function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
