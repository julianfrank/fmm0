// Browser File System Access API helpers (Chromium). All functions are safe to
// call on unsupported browsers - callers should feature-detect first.

export type JsonFileHandle = FileSystemFileHandle;

const DB_NAME = "fmm0_fs_handles";
const DB_VERSION = 1;
const STORE = "handles";

type HandleKind = "export-json" | "import-json";

export function supportsOpenFilePicker(): boolean {
  return typeof window !== "undefined" && window.isSecureContext && "showOpenFilePicker" in window;
}

export function supportsSaveFilePicker(): boolean {
  return typeof window !== "undefined" && window.isSecureContext && "showSaveFilePicker" in window;
}

function jsonPickerTypes() {
  return [
    {
      description: "JSON files",
      accept: { "application/json": [".json"] as string[] },
    },
  ];
}

export async function pickJsonOpenFile(): Promise<JsonFileHandle | null> {
  try {
    const [handle] = await (
      window as unknown as {
        showOpenFilePicker: (opts?: unknown) => Promise<FileSystemFileHandle[]>;
      }
    ).showOpenFilePicker({
      multiple: false,
      types: jsonPickerTypes(),
      excludeAcceptAllOption: false,
    });
    return handle ?? null;
  } catch (err) {
    if (isAbort(err)) return null;
    throw err;
  }
}

export async function pickJsonSaveFile(suggestedName: string): Promise<JsonFileHandle | null> {
  try {
    const handle = await (
      window as unknown as {
        showSaveFilePicker: (opts?: unknown) => Promise<FileSystemFileHandle>;
      }
    ).showSaveFilePicker({
      suggestedName,
      types: jsonPickerTypes(),
      excludeAcceptAllOption: false,
    });
    return handle ?? null;
  } catch (err) {
    if (isAbort(err)) return null;
    throw err;
  }
}

export async function readFileFromHandle(handle: JsonFileHandle): Promise<File> {
  return handle.getFile();
}

export async function writeJsonToHandle(handle: JsonFileHandle, contents: string): Promise<void> {
  const writable = await handle.createWritable();
  try {
    await writable.write(contents);
    await writable.close();
  } catch (err) {
    try {
      await writable.abort();
    } catch {
      // ignore
    }
    throw err;
  }
}

export async function verifyHandlePermission(
  handle: JsonFileHandle,
  mode: "read" | "readwrite",
): Promise<boolean> {
  const h = handle as unknown as {
    queryPermission?: (desc?: { mode?: string }) => Promise<PermissionState>;
    requestPermission?: (desc?: { mode?: string }) => Promise<PermissionState>;
  };
  const desc = { mode };
  try {
    if (h.queryPermission) {
      const state = await h.queryPermission(desc);
      if (state === "granted") return true;
      if (state === "denied") return false;
    }
    if (h.requestPermission) {
      const state = await h.requestPermission(desc);
      return state === "granted";
    }
    return true;
  } catch {
    return false;
  }
}

function isAbort(err: unknown): boolean {
  return err instanceof DOMException && err.name === "AbortError";
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
  });
}

export async function saveHandle(kind: HandleKind, handle: JsonFileHandle): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(handle, kind);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        const err = tx.error;
        db.close();
        reject(err);
      };
    });
  } catch {
    // Non-fatal: handle persistence is a convenience.
  }
}

export async function loadHandle(kind: HandleKind): Promise<JsonFileHandle | null> {
  try {
    const db = await openDb();
    return await new Promise<JsonFileHandle | null>((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const req = tx.objectStore(STORE).get(kind);
      req.onerror = () => {
        const err = req.error;
        db.close();
        reject(err);
      };
      req.onsuccess = () => {
        const value = (req.result as JsonFileHandle | undefined) ?? null;
        db.close();
        resolve(value);
      };
    });
  } catch {
    return null;
  }
}

export async function clearHandle(kind: HandleKind): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).delete(kind);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        const err = tx.error;
        db.close();
        reject(err);
      };
    });
  } catch {
    // ignore
  }
}
