interface CachedIndexConfig<T> {
  dbName: string;
  storeName: string;
  version: number;
  fetchAll: () => Promise<T[]>;
  ttlMs?: number;
  forzarRecarga?: boolean;
  alRefrescar?: (items: T[]) => void;
}

interface StoredEntry<T> {
  version: number;
  items: T[];
  cachedAt?: number;
}

// Cada índice usa su propia BD física para no coordinar versiones de object stores.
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

function estaCaducado(entrada: StoredEntry<unknown>, ttlMs?: number): boolean {
  if (ttlMs === undefined) return false;
  if (entrada.cachedAt === undefined) return true;
  return Date.now() - entrada.cachedAt > ttlMs;
}

const recargasEnCurso = new Map<string, Promise<void>>();

export async function loadCachedIndex<T>({
  dbName,
  storeName,
  version,
  fetchAll,
  ttlMs,
  forzarRecarga = false,
  alRefrescar,
}: CachedIndexConfig<T>): Promise<T[]> {
  const clave = physicalDbName(dbName, storeName);
  const db = await openDb(dbName, storeName);
  try {
    const cached = await getEntry<T>(db, storeName);
    if (!forzarRecarga && cached && cached.version === version) {
      if (estaCaducado(cached, ttlMs) && !recargasEnCurso.has(clave)) {
        const tarea = (async () => {
          try {
            const nuevos = await fetchAll();
            const dbSegundoPlano = await openDb(dbName, storeName);
            try {
              await putEntry(dbSegundoPlano, storeName, { version, items: nuevos, cachedAt: Date.now() });
            } finally {
              dbSegundoPlano.close();
            }
            alRefrescar?.(nuevos);
          } catch {
            // Si falla la actualización silenciosa, conservamos la copia en caché.
          } finally {
            recargasEnCurso.delete(clave);
          }
        })();
        recargasEnCurso.set(clave, tarea);
      }
      return cached.items;
    }

    const items = await fetchAll();
    await putEntry(db, storeName, { version, items, cachedAt: Date.now() });
    return items;
  } finally {
    db.close();
  }
}

export async function limpiarIndiceCache(dbName: string, storeName: string): Promise<void> {
  const db = await openDb(dbName, storeName);
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete('entry');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
