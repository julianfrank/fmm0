import { describe, it, expect, beforeAll } from "vite-plus/test";
import {
  storage,
  decodeExportPayload,
  EXPORT_DATA_KEYS,
  emptyFinancialData,
  SCHEMA_VERSION,
} from "./storage";

describe("Storage encryption / decryption (v1.1 ledger)", () => {
  beforeAll(async () => {
    await storage.unlock("TestPass123!");
  });

  it("unlock derives a session key from password", async () => {
    storage.lock();
    expect(storage.isUnlocked).toBe(false);
    await storage.unlock("TestPass123!");
    expect(storage.isUnlocked).toBe(true);
  });

  it("encryptValue returns a base64 AES-GCM ciphertext string and decryptValue recovers it", async () => {
    const data = emptyFinancialData();
    data.orKey = "sk-or-secret-key";
    data.profile = { name: "Alex" };
    const enc = await storage.encryptValue(data);
    expect(typeof enc).toBe("string");
    expect(enc).not.toContain("sk-or-secret-key");
    const decoded = await storage.decryptValue<any>(enc);
    expect(decoded).toEqual(data);
  });

  it("buildExportPayload encrypts leaf values recursively while preserving structure", async () => {
    const data = emptyFinancialData();
    data.orKey = "sk-enc";
    data.profile = { name: "Bob" };
    data.orModel = "openrouter/free";
    data.primaryProvider = "openrouter";
    data.networthHistory = [
      { month: "2026-01", totalAssets: 500, totalExpenses: 100, networth: 400 },
    ];
    const payload = (await storage.buildExportPayload(data)) as any;
    for (const key of EXPORT_DATA_KEYS) expect(payload[key]).toBeDefined();
    expect(payload.ledger).toBeDefined();
    expect(payload.profile.name).toBeDefined();
    expect(typeof payload.profile.name).toBe("string");
    const json = JSON.stringify(payload);
    expect(json).not.toContain("sk-enc");
    expect(json).not.toContain("Bob");
    expect(json).not.toContain("openrouter/free");
  });

  it("buildExportPayload includes the schema version tag", async () => {
    const data = emptyFinancialData();
    const payload = await storage.buildExportPayload(data);
    expect(payload.version).toBe(SCHEMA_VERSION);
    expect(payload.version).toBe("1.1");
    expect(typeof payload.exportedAt).toBe("string");
  });

  it("decodeExportPayload restores the original data from an export payload", async () => {
    const data = emptyFinancialData();
    data.orKey = "sk-plain-export";
    data.profile = { name: "Carol" };
    const payload = await storage.buildExportPayload(data);
    const decoded = (await decodeExportPayload(
      JSON.parse(JSON.stringify(payload)),
      "TestPass123!",
    )) as any;
    expect(decoded.orKey).toBe("sk-plain-export");
    expect(decoded.profile).toEqual({ name: "Carol" });
    expect(decoded.ledger).toBeDefined();
    expect(Array.isArray(decoded.ledger.accounts)).toBe(true);
    expect(Array.isArray(decoded.ledger.entries)).toBe(true);
  });

  it("decodeExportPayload rejects legacy v1.0 exports (version mismatch)", async () => {
    const data = emptyFinancialData();
    const payload = await storage.buildExportPayload(data);
    const v1 = { ...payload, version: "1.0" };
    await expect(
      decodeExportPayload(JSON.parse(JSON.stringify(v1)), "TestPass123!"),
    ).rejects.toThrow(/Schema version mismatch/i);
  });

  it("decodeExportPayload rejects payloads without a version tag (legacy unsupported)", async () => {
    const data = emptyFinancialData();
    const payload = await storage.buildExportPayload(data);
    const versionless = { ...payload } as any;
    delete versionless.version;
    await expect(
      decodeExportPayload(JSON.parse(JSON.stringify(versionless)), "TestPass123!"),
    ).rejects.toThrow(/Schema version mismatch/i);
  });

  it("rejects plaintext exports (non-encrypted leaf values for data fields)", async () => {
    await expect(
      decodeExportPayload(
        {
          version: "1.1",
          ledger: { accounts: [{ id: "x", name: "not-encrypted" }], entries: [] },
          orKey: "plain",
          profile: { name: "X" },
        },
        "TestPass123!",
      ),
    ).rejects.toThrow(/plaintext|Invalid encrypted export/i);
  });

  it("rejects garbage ciphertext that cannot be decrypted", async () => {
    await expect(
      decodeExportPayload(
        {
          version: "1.1",
          ledger: { accounts: [{ id: "x", name: "not-valid-ciphertext" }], entries: [] },
        },
        "TestPass123!",
      ),
    ).rejects.toThrow(/Invalid encrypted export|plaintext/i);
  });

  it("requires a password to decode an export", async () => {
    await expect(decodeExportPayload({ version: "1.1" }, "")).rejects.toThrow(
      /password is required/i,
    );
  });

  it("reconstructs nested ledger structure with all leaf values encrypted", async () => {
    const data = emptyFinancialData();
    data.profile = { name: "Eve" };
    data.ledger.entries.push({
      id: "e1",
      date: "2026-01-10",
      month: "2026-01",
      memo: "Test",
      source: "manual",
      createdAt: "2026-01-10T00:00:00.000Z",
      postings: [
        { accountId: "sys_cash", amount: 100, side: "debit", note: "in" },
        { accountId: "inc_general", amount: 100, side: "credit", note: "out" },
      ],
    } as any);
    const payload = await storage.buildExportPayload(data);
    const decoded = (await decodeExportPayload(
      JSON.parse(JSON.stringify(payload)),
      "TestPass123!",
    )) as any;
    expect(decoded.profile?.name).toEqual("Eve");
    expect(Array.isArray(decoded.ledger.accounts)).toBe(true);
    expect(Array.isArray(decoded.ledger.entries)).toBe(true);
    expect(decoded.ledger.entries[0].memo).toEqual("Test");
    expect(decoded.ledger.entries[0].postings[0].amount).toBe(100);
  });
});
