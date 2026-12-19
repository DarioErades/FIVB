import 'fake-indexeddb/auto';
import { test, expect, vi, beforeEach } from 'vitest';
import { loadCachedIndex } from './localIndex';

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
