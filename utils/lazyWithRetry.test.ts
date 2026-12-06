import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isChunkLoadError,
  importWithRetry,
  CHUNK_RELOAD_STORAGE_KEY,
} from './lazyWithRetry.ts';

test('isChunkLoadError recognizes dynamic import and Vite chunk failures', () => {
  assert.equal(
    isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: http://127.0.0.1:5173/src/App.tsx')),
    true
  );
  assert.equal(isChunkLoadError(new Error('Importing a module script failed.')), true);
  assert.equal(isChunkLoadError(new Error('504 (Outdated Optimize Dep)')), true);
  assert.equal(isChunkLoadError(new TypeError('Cannot read properties of undefined')), false);
});

test('importWithRetry recovers on transient chunk fetch failure without reloading page', async () => {
  let calls = 0;
  const retries: number[] = [];
  let reloaded = false;

  const result = await importWithRetry(
    async () => {
      calls++;
      if (calls < 3) {
        throw new TypeError('Failed to fetch dynamically imported module: http://127.0.0.1:5173/src/App.tsx');
      }
      return { ok: true };
    },
    {
      maxRetries: 3,
      retryDelaysMs: [1, 1, 1],
      sleep: async () => {},
      onRetry: (attempt) => retries.push(attempt),
      triggerReload: () => {
        reloaded = true;
      },
      storage: null,
      isDev: false,
    }
  );

  assert.deepEqual(result, { ok: true });
  assert.equal(calls, 3);
  assert.deepEqual(retries, [1, 2]);
  assert.equal(reloaded, false);
});

test('importWithRetry triggers at most one guarded reload within cooldown window', async () => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };

  let reloadCount = 0;
  let currentNow = 100_000;

  const firstAttempt = importWithRetry(
    async () => {
      throw new TypeError('Failed to fetch dynamically imported module: http://127.0.0.1:5173/src/App.tsx');
    },
    {
      maxRetries: 1,
      sleep: async () => {},
      storage: mockStorage,
      now: () => currentNow,
      triggerReload: () => {
        reloadCount++;
      },
      isDev: false,
    }
  );

  const raceResult = await Promise.race([
    firstAttempt.then(() => 'resolved', () => 'rejected'),
    new Promise((resolve) => setTimeout(() => resolve('pending'), 20)),
  ]);
  assert.equal(raceResult, 'pending');
  assert.equal(reloadCount, 1);
  assert.equal(store.get(CHUNK_RELOAD_STORAGE_KEY), '100000');

  currentNow = 105_000;
  await assert.rejects(
    importWithRetry(
      async () => {
        throw new TypeError('Failed to fetch dynamically imported module: http://127.0.0.1:5173/src/App.tsx');
      },
      {
        maxRetries: 1,
        sleep: async () => {},
        storage: mockStorage,
        now: () => currentNow,
        triggerReload: () => {
          reloadCount++;
        },
        isDev: false,
      }
    ),
    /Failed to fetch dynamically imported module/
  );
  assert.equal(reloadCount, 1);
});
