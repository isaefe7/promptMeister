/**
 * Local privacy vault: variable values per module, kept in this browser's IndexedDB only.
 * Nothing here is ever sent anywhere; the app makes no network requests.
 */
export type VaultValues = Record<string, string>;

const DB = 'syntaprompt-vault';
const STORE = 'values';

export class Vault {
  private db?: Promise<IDBDatabase>;

  constructor(private readonly factory: IDBFactory = globalThis.indexedDB) {}

  private open(): Promise<IDBDatabase> {
    this.db ??= new Promise((resolve, reject) => {
      const req = this.factory.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return this.db;
  }

  private async run<T>(mode: IDBTransactionMode, op: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = op(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }

  async get(moduleId: string): Promise<VaultValues> {
    return ((await this.run('readonly', (s) => s.get(moduleId))) as VaultValues | undefined) ?? {};
  }

  /** Replaces the values of a module; empty values are dropped, an empty set deletes the entry. */
  async set(moduleId: string, values: VaultValues): Promise<void> {
    const kept = Object.fromEntries(Object.entries(values).filter(([, v]) => v !== ''));
    if (Object.keys(kept).length === 0) await this.run('readwrite', (s) => s.delete(moduleId));
    else await this.run('readwrite', (s) => s.put(kept, moduleId));
  }

  async modules(): Promise<string[]> {
    return ((await this.run('readonly', (s) => s.getAllKeys())) as IDBValidKey[]).map(String);
  }

  async clear(): Promise<void> {
    await this.run('readwrite', (s) => s.clear());
  }
}
