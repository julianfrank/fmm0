// src/utils/storage.test.ts
// Unit tests for encrypted export/import (AES-GCM via Web Crypto).
// Run with `vp test` (Vite+ Vitest).

import { describe, it, expect, beforeAll } from "vite-plus/test";
import {
  storage,
  decodeExportPayload,
  EXPORT_DATA_KEYS,
  emptyFinancialData,
  SCHEMA_VERSION,
} from "./storage";

describe("Storage encryption / decryption", () => {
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
    expect(enc.length).toBeGreaterThan(0);
    // The raw key never appears in clear text
    expect(enc).not.toContain("sk-or-secret-key");
    const decoded = await storage.decryptValue(enc);
    expect(decoded).toEqual(data);
  });

  it("buildExportPayload encrypts leaf values recursively while preserving structure", async () => {
    const data = emptyFinancialData();
    data.orKey = "sk-enc";
    data.profile = { name: "Bob" };
    data.orModel = "openrouter/free";
    data.primaryProvider = "openrouter";
    data.assets = [
      {
        id: "a1",
        name: "Cash",
        type: "cash",
        value: 100,
        createdAt: "2026-01-01T00:00:00.000Z",
      },
    ];
    data.expenses = [
      {
        id: "e1",
        category: "food",
        amount: 20,
        description: "Lunch",
        date: "2026-01-01",
        createdAt: "2026-01-01T00:00:00.000Z",
      },
    ];
    data.networthHistory = [
      { month: "2026-01", totalAssets: 500, totalExpenses: 100, networth: 400 },
    ];
    data.extracts = [
      {
        id: "p1",
        fileName: "stmt1.pdf",
        extractedAt: "2026-01-01T00:00:00.000Z",
        transactions: [],
      },
    ];
    data.goals = [
      {
        id: "g1",
        name: "New phone",
        targetAmount: 500,
        savedSoFar: 0,
        targetDate: "2026-12",
        category: "other",
        priority: "medium",
      },
    ];
    data.budgetLines = [{ id: "b1", category: "income", item: "Fixed spend", budgeted: 200 }];
    data.members = [
      { id: "m1", name: "Alice", aliases: [], createdAt: "2026-01-01", source: "manual" },
    ];

    const payload = await storage.buildExportPayload(data);

    // Every top-level field exists and is a structure with encrypted leaves
    for (const key of EXPORT_DATA_KEYS) {
      expect(payload[key]).toBeDefined();
    }

    // Arrays retain their type but leaf values are now ciphertext strings
    expect(Array.isArray(payload.assets)).toBe(true);
    expect(Array.isArray(payload.expenses)).toBe(true);
    expect(Array.isArray(payload.networthHistory)).toBe(true);
    expect(Array.isArray(payload.extracts)).toBe(true);
    expect(Array.isArray(payload.goals)).toBe(true);
    expect(Array.isArray(payload.budgetLines)).toBe(true);
    expect(Array.isArray(payload.members)).toBe(true);

    // Profile is an object with encrypted leaf values
    expect(typeof payload.profile).toBe("object");
    const profile = payload.profile as { name: string };
    expect(profile.name).toBeDefined();
    expect(typeof profile.name).toBe("string"); // this would be an encrypted string

    // Primitive fields inside structures should be encrypted strings
    // Note: the encrypted value replaces the original primitive with a base64 string
    const assets = payload.assets as Array<Record<string, unknown>>;
    const firstAsset = assets[0];
    expect(firstAsset).toBeDefined();
    expect(typeof firstAsset.name).toBe("string"); // encrypted ciphertext
    expect(typeof firstAsset.type).toBe("string"); // encrypted ciphertext
    expect(typeof firstAsset.value).toBe("string"); // encrypted ciphertext

    // JSON should not contain plaintext values
    const json = JSON.stringify(payload);
    expect(json).not.toContain("sk-enc");
    expect(json).not.toContain("Bob");
    expect(json).not.toContain("100");
    expect(json).not.toContain("openrouter/free");
  });

  it("buildExportPayload includes the schema version tag", async () => {
    const data = emptyFinancialData();
    const payload = await storage.buildExportPayload(data);
    expect(payload.version).toBe(SCHEMA_VERSION);
    expect(typeof payload.exportedAt).toBe("string");
  });

  it("decodeExportPayload restores the original data from an export payload", async () => {
    const data = emptyFinancialData();
    data.orKey = "sk-plain-export";
    data.profile = { name: "Carol" };
    data.assets = [
      {
        id: "a1",
        name: "Cash",
        type: "cash",
        value: 100,
        note: "cash note",
        createdAt: "2026-01-01T00:00:00.000Z",
      },
    ];
    const payload = await storage.buildExportPayload(data);
    const decoded = await decodeExportPayload(JSON.parse(JSON.stringify(payload)), "TestPass123!");
    expect(decoded.orKey).toBe("sk-plain-export");
    expect(decoded.profile).toEqual({ name: "Carol" });
    expect(Array.isArray(decoded.assets)).toBe(true);
    expect(decoded.assets?.[0]?.id).toBe("a1");
    expect(decoded.assets?.[0]?.name).toEqual("Cash");
    expect(decoded.assets?.[0]?.type).toEqual("cash");
    expect(decoded.assets?.[0]?.value).toBe(100);
    expect(decoded.assets?.[0]?.note).toEqual("cash note");
    expect(decoded.assets?.[0]?.createdAt).toEqual("2026-01-01T00:00:00.000Z");
  });

  it("decodeExportPayload accepts payloads without a version tag (backwards compat)", async () => {
    const data = emptyFinancialData();
    data.orKey = "sk-versionless";
    data.profile = { name: "Dan" };
    const payload = await storage.buildExportPayload(data);
    // Simulate an old export without a version tag
    const versionless = { ...payload };
    delete (versionless as Record<string, unknown>).version;
    const decoded = await decodeExportPayload(
      JSON.parse(JSON.stringify(versionless)),
      "TestPass123!",
    );
    expect(decoded.orKey).toBe("sk-versionless");
    expect(decoded.profile).toEqual({ name: "Dan" });
  });

  it("decodeExportPayload rejects payloads with a mismatched schema version", async () => {
    const data = emptyFinancialData();
    data.orKey = "sk-old-version";
    const payload = await storage.buildExportPayload(data);
    const mismatched = { ...payload, version: "0.9" };
    await expect(
      decodeExportPayload(JSON.parse(JSON.stringify(mismatched)), "TestPass123!"),
    ).rejects.toThrow(/Schema version mismatch/i);
  });

  it("rejects plaintext exports (non-encrypted leaf values for data fields)", async () => {
    await expect(
      decodeExportPayload(
        {
          assets: [{ id: "x", name: "not-encrypted" }],
          orKey: "plain",
          profile: { name: "X" },
        },
        "TestPass123!",
      ),
    ).rejects.toThrow(/plaintext/i);
  });

  it("rejects garbage ciphertext that cannot be decrypted", async () => {
    await expect(
      decodeExportPayload({ assets: [{ name: "not-valid-ciphertext" }] }, "TestPass123!"),
    ).rejects.toThrow(/plaintext/i);
  });

  it("requires a password to decode an export", async () => {
    await expect(decodeExportPayload({ version: "1.0" }, "")).rejects.toThrow(
      /password is required/i,
    );
  });

  it("reconstructs nested structure with all leaf values encrypted", async () => {
    // This tests a full structure round-trip
    const data = emptyFinancialData();
    data.orKey = "sk-structure-test";
    data.profile = { name: "Eve" };
    data.assets = [
      { id: "a1", name: "Gold", type: "gold", value: 1000, note: "heavy", createdAt: "2024-06-15" },
    ];
    data.expenses = [
      {
        id: "e1",
        category: "utilities",
        amount: 150,
        date: "2026-01-10",
        description: "electric bill",
        createdAt: "2026-01-10T00:00:00.000Z",
      },
    ];
    data.networthHistory = [
      { month: "2026-01", totalAssets: 5000, totalExpenses: 200, networth: 4800 },
    ];

    const payload = await storage.buildExportPayload(data);
    const decoded = await decodeExportPayload(JSON.parse(JSON.stringify(payload)), "TestPass123!");

    // Verify structure and types
    expect(decoded.profile?.name).toEqual("Eve");
    expect(Array.isArray(decoded.assets)).toBe(true);
    expect(decoded.assets?.[0]?.name).toEqual("Gold");
    expect(decoded.assets?.[0]?.type).toEqual("gold");
    expect(decoded.assets?.[0]?.value).toBe(1000);
    expect(decoded.assets?.[0]?.note).toEqual("heavy");
    expect(decoded.assets?.[0]?.createdAt).toEqual("2024-06-15");

    expect(Array.isArray(decoded.expenses)).toBe(true);
    expect(decoded.expenses?.[0]?.category).toEqual("utilities");
    expect(decoded.expenses?.[0]?.amount).toBe(150);
    expect(decoded.expenses?.[0]?.date).toEqual("2026-01-10");
    expect(decoded.expenses?.[0]?.description).toEqual("electric bill");

    expect(Array.isArray(decoded.networthHistory)).toBe(true);
    expect(decoded.networthHistory?.[0]?.month).toEqual("2026-01");
    expect(decoded.networthHistory?.[0]?.totalAssets).toBe(5000);
    expect(decoded.networthHistory?.[0]?.totalExpenses).toBe(200);
    expect(decoded.networthHistory?.[0]?.networth).toBe(4800);
  });
});
