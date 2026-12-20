import 'fake-indexeddb/auto';
import { test, expect, vi, beforeEach } from 'vitest';
import { limpiarIndiceCache, loadCachedIndex } from './localIndex';

beforeEach(async () => {
  indexedDB = new IDBFactory();
});

test('fetches and stores the list on first load', async () => {
  const fetchAll = vi.fn().mockResolvedValue([{ id: 1 }, { id: 2 }]);

  const result = await loadCachedIndex({ dbName: 'test-db', storeName: 'items', version: 1, fetchAll });

  expect(result).toEqual([{ id: 1 }, { id: 2 }]);
  expect(fetchAll).toHaveBeenCalledTimes(1);
});

test('reuses the cached list when the version is unchanged', async () => {
  const fetchAll = vi.fn().mockResolvedValue([{ id: 1 }]);
  await loadCachedIndex({ dbName: 'test-db-2', storeName: 'items', version: 1, fetchAll });

  const result = await loadCachedIndex({ dbName: 'test-db-2', storeName: 'items', version: 1, fetchAll });

  expect(result).toEqual([{ id: 1 }]);
  expect(fetchAll).toHaveBeenCalledTimes(1);
});

test('supports two different stores in the same database (regression: second store must still get created)', async () => {
  const fetchStoreA = vi.fn().mockResolvedValue([{ id: 'a' }]);
  const fetchStoreB = vi.fn().mockResolvedValue([{ id: 'b' }]);

  const resultA = await loadCachedIndex({ dbName: 'shared-db', storeName: 'storeA', version: 1, fetchAll: fetchStoreA });
  const resultB = await loadCachedIndex({ dbName: 'shared-db', storeName: 'storeB', version: 1, fetchAll: fetchStoreB });

  expect(resultA).toEqual([{ id: 'a' }]);
  expect(resultB).toEqual([{ id: 'b' }]);
});

test('refetches when the version changes', async () => {
  const fetchAllV1 = vi.fn().mockResolvedValue([{ id: 1 }]);
  await loadCachedIndex({ dbName: 'test-db-3', storeName: 'items', version: 1, fetchAll: fetchAllV1 });

  const fetchAllV2 = vi.fn().mockResolvedValue([{ id: 1 }, { id: 2 }]);
  const result = await loadCachedIndex({ dbName: 'test-db-3', storeName: 'items', version: 2, fetchAll: fetchAllV2 });

  expect(result).toEqual([{ id: 1 }, { id: 2 }]);
  expect(fetchAllV2).toHaveBeenCalledTimes(1);
});

test('devuelve caché y revalida en segundo plano cuando caduca el TTL', async () => {
  const inicial = vi.fn().mockResolvedValue([{ id: 1 }]);
  await loadCachedIndex({ dbName: 'test-ttl', storeName: 'items', version: 1, fetchAll: inicial, ttlMs: 1000 });

  const actualizado = vi.fn().mockResolvedValue([{ id: 1 }, { id: 2 }]);
  const alRefrescar = vi.fn();
  const ahoraOriginal = Date.now;
  Date.now = () => ahoraOriginal() + 5000;
  try {
    const inmediato = await loadCachedIndex({
      dbName: 'test-ttl',
      storeName: 'items',
      version: 1,
      fetchAll: actualizado,
      ttlMs: 1000,
      alRefrescar,
    });
    expect(inmediato).toEqual([{ id: 1 }]);
    await vi.waitFor(() => expect(alRefrescar).toHaveBeenCalledWith([{ id: 1 }, { id: 2 }]));
  } finally {
    Date.now = ahoraOriginal;
  }
});

test('limpiarIndiceCache fuerza una descarga nueva', async () => {
  const fetch1 = vi.fn().mockResolvedValue([{ id: 1 }]);
  await loadCachedIndex({ dbName: 'test-clear', storeName: 'items', version: 1, fetchAll: fetch1 });
  await limpiarIndiceCache('test-clear', 'items');

  const fetch2 = vi.fn().mockResolvedValue([{ id: 2 }]);
  const resultado = await loadCachedIndex({ dbName: 'test-clear', storeName: 'items', version: 1, fetchAll: fetch2 });
  expect(resultado).toEqual([{ id: 2 }]);
  expect(fetch2).toHaveBeenCalledTimes(1);
});
