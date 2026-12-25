// src/utils/db.ts
// IndexedDB wrapper for encrypted storage

const DB_NAME = 'fmm0_db';
const DB_VERSION = 1;

interface EncryptedStore {
  name: string;
  value: ArrayBuffer;
}

export const db = {
  // Open connection
  async open(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
      
      request.onupgradeneeded = (event) => {
        const db = request.result;
        if (!db.objectStoreNames.contains('encrypted')) {
          db.createObjectStore('encrypted', { keyPath: 'name' });
        }
      };
    });
  },

  // Save encrypted value by key name
  async save(name: string, value: ArrayBuffer): Promise<void> {
    const dbConn = await this.open();
    return new Promise((resolve, reject) => {
      const tx = dbConn.transaction('encrypted', 'readwrite');
      const store = tx.objectStore('encrypted');
      const record: EncryptedStore = { name, value };
      const req = store.put(record);
      req.onerror = () => reject(req.error);
      req.onsuccess = () => resolve();
      tx.oncomplete = () => dbConn.close();
    });
  },

  // Load encrypted value by key name
  async load(name: string): Promise<ArrayBuffer | null> {
    const dbConn = await this.open();
    return new Promise((resolve, reject) => {
      const tx = dbConn.transaction('encrypted', 'readonly');
      const store = tx.objectStore('encrypted');
      const req = store.get(name);
      req.onerror = () => reject(req.error);
      req.onsuccess = () => {
        const result = req.result as EncryptedStore | undefined;
        resolve(result ? result.value : null);
      };
      tx.oncomplete = () => dbConn.close();
    });
  },

  // Delete value by key name
  async remove(name: string): Promise<void> {
    const dbConn = await this.open();
    return new Promise((resolve, reject) => {
      const tx = dbConn.transaction('encrypted', 'readwrite');
      const store = tx.objectStore('encrypted');
      const req = store.delete(name);
      req.onerror = () => reject(req.error);
      req.onsuccess = () => resolve();
      tx.oncomplete = () => dbConn.close();
    });
  },

  // Clear all values
  async clear(): Promise<void> {
    const dbConn = await this.open();
    return new Promise((resolve, reject) => {
      const tx = dbConn.transaction('encrypted', 'readwrite');
      const store = tx.objectStore('encrypted');
      const req = store.clear();
      req.onerror = () => reject(req.error);
      req.onsuccess = () => resolve();
      tx.oncomplete = () => dbConn.close();
    });
  }
};