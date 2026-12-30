// src/utils/crypto.ts
// PBKDF2 + AES-GCM encryption/decryption using Web Crypto API
// NOTE: uses the browser's global crypto (globalThis.crypto), not this module's exports

const subtle = globalThis.crypto.subtle;
const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export const PBKDF2_ITERATIONS = 100_000;

// Derive an AES-GCM key from a password
export async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const passwordKey = await subtle.importKey("raw", textEncoder.encode(password), "PBKDF2", false, [
    "deriveKey",
  ]);

  return subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt as unknown as BufferSource,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    passwordKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

// Encrypt data; returns iv(12 bytes) + ciphertext
export async function encrypt(data: Uint8Array, key: CryptoKey): Promise<Uint8Array> {
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = new Uint8Array(
    await subtle.encrypt({ name: "AES-GCM", iv }, key, data as unknown as BufferSource),
  );
  const result = new Uint8Array(12 + ciphertext.length);
  result.set(iv, 0);
  result.set(ciphertext, 12);
  return result;
}

// Decrypt data (iv must be the first 12 bytes)
export async function decrypt(encryptedData: Uint8Array, key: CryptoKey): Promise<Uint8Array> {
  const iv = encryptedData.slice(0, 12);
  const ciphertext = encryptedData.slice(12);
  const plaintext = await subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    ciphertext as unknown as BufferSource,
  );
  return new Uint8Array(plaintext);
}

// Serialize -> encrypt -> return bytes
export async function encryptJSON(obj: unknown, key: CryptoKey): Promise<Uint8Array> {
  return encrypt(textEncoder.encode(JSON.stringify(obj)), key);
}

// Decrypt -> deserialize
export async function decryptJSON<T>(encryptedData: Uint8Array, key: CryptoKey): Promise<T> {
  const plaintext = await decrypt(encryptedData, key);
  return JSON.parse(textDecoder.decode(plaintext)) as T;
}

// Generate a random string (e.g. for salts or API keys)
export function randomString(length = 32): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const values = globalThis.crypto.getRandomValues(new Uint32Array(length));
  return Array.from(values, (v) => chars[v % chars.length]).join("");
}

// Base64 encode/decode for binary Uint8Array (browser + Node globalThis)
export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return globalThis.btoa(binary);
}
export function base64ToBytes(base64: string): Uint8Array {
  const binary = globalThis.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
