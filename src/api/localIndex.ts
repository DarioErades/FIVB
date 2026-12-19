interface CachedIndexConfig<T> {
  dbName: string;
  storeName: string;
  version: number;
  fetchAll: () => Promise<T[]>;
}

interface StoredEntry<T> {
  version: number;
  items: T[];
}

// Each cached list gets its own physical IndexedDB database (named by
// dbName+storeName), so there's never a need to coordinate multiple object
// stores — and their version numbers — inside one shared database.
function physicalDbName(dbName: string, storeName: string): string {
  return `${dbName}::${storeName}`;
}

function openDb(dbName: string, storeName: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(physicalDbName(dbName, storeName), 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(storeName);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function getEntry<T>(db: IDBDatabase, storeName: string): Promise<StoredEntry<T> | undefined> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const request = tx.objectStore(storeName).get('entry');
    request.onsuccess = () => resolve(request.result as StoredEntry<T> | undefined);
    request.onerror = () => reject(request.error);
  });
}

function putEntry<T>(db: IDBDatabase, storeName: string, entry: StoredEntry<T>): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(entry, 'entry');
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadCachedIndex<T>({ dbName, storeName, version, fetchAll }: CachedIndexConfig<T>): Promise<T[]> {
  const db = await openDb(dbName, storeName);
  try {
    const cached = await getEntry<T>(db, storeName);
    if (cached && cached.version === version) {
      return cached.items;
    }

    const items = await fetchAll();
    await putEntry(db, storeName, { version, items });
    return items;
  } finally {
    db.close();
  }
}
