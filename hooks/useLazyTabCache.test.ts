import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createTabPrefetcher,
  scheduleIdleTabWarmup,
  type IdleWarmupSchedulerHost,
} from './useLazyTabCache.ts';

test('createTabPrefetcher deduplicates loads and retries after failure', async () => {
  let aCalls = 0;
  let bCalls = 0;
  let shouldFailB = true;

  const prefetcher = createTabPrefetcher<'a' | 'b' | 'c'>({
    a: async () => {
      aCalls += 1;
    },
    b: async () => {
      bCalls += 1;
      if (shouldFailB) {
        throw new Error('network error');
      }
    },
  });

  await prefetcher.prefetch('a');
  await prefetcher.prefetch('a');
  assert.equal(aCalls, 1);
  assert.equal(prefetcher.hasPrefetched('a'), true);

  // Missing loader is a safe no-op
  await prefetcher.prefetch('c');
  assert.equal(prefetcher.hasPrefetched('c'), false);

  // Failed load evicts from cache so subsequent call retries
  await prefetcher.prefetch('b');
  assert.equal(bCalls, 1);
  assert.equal(prefetcher.hasPrefetched('b'), false);

  shouldFailB = false;
  await prefetcher.prefetch('b');
  assert.equal(bCalls, 2);
  assert.equal(prefetcher.hasPrefetched('b'), true);
  assert.equal(prefetcher.getPrefetchedCount(), 2);
});

test('scheduleIdleTabWarmup warms uncached tabs sequentially via requestIdleCallback and supports cancel', async () => {
  const timeouts = new Map<number, () => void>();
  const idles = new Map<number, () => void>();
  let nextId = 1;

  const host: IdleWarmupSchedulerHost = {
    setTimeout(cb) {
      const id = nextId++;
      timeouts.set(id, cb);
      return id;
    },
    clearTimeout(id) {
      timeouts.delete(id);
    },
    requestIdleCallback(cb) {
      const id = nextId++;
      idles.set(id, cb);
      return id;
    },
    cancelIdleCallback(id) {
      idles.delete(id);
    },
  };

  const loaded: string[] = [];
  const cache = new Set<string>(['b']);

  const cancel = scheduleIdleTabWarmup({
    order: ['a', 'b', 'c', 'd'],
    prefetch: async (tab) => {
      loaded.push(tab);
      cache.add(tab);
    },
    hasPrefetched: (tab) => cache.has(tab),
    startDelayMs: 300,
    host,
  });

  // Initial start delay timer is scheduled
  assert.equal(timeouts.size, 1);
  const [startTimerId, startFn] = Array.from(timeouts.entries())[0];
  timeouts.delete(startTimerId);
  startFn();

  // First idle step schedules 'a'
  assert.equal(idles.size, 1);
  const [idle1, run1] = Array.from(idles.entries())[0];
  idles.delete(idle1);
  run1();
  await Promise.resolve();
  await Promise.resolve();
  assert.deepEqual(loaded, ['a']);

  // Next idle step skips already-cached 'b' and schedules 'c'
  assert.equal(idles.size, 1);
  const [idle2, run2] = Array.from(idles.entries())[0];
  idles.delete(idle2);
  run2();
  await Promise.resolve();
  await Promise.resolve();
  assert.deepEqual(loaded, ['a', 'c']);

  // Cancelling clears the pending idle callback for 'd'
  assert.equal(idles.size, 1);
  cancel();
  assert.equal(idles.size, 0);
  assert.deepEqual(loaded, ['a', 'c']);
});

test('scheduleIdleTabWarmup falls back to setTimeout when requestIdleCallback is unavailable', async () => {
  const timeouts = new Map<number, () => void>();
  let nextId = 1;

  const host: IdleWarmupSchedulerHost = {
    setTimeout(cb) {
      const id = nextId++;
      timeouts.set(id, cb);
      return id;
    },
    clearTimeout(id) {
      timeouts.delete(id);
    },
  };

  const loaded: string[] = [];
  scheduleIdleTabWarmup({
    order: ['x', 'y'],
    prefetch: async (tab) => {
      loaded.push(tab);
    },
    host,
  });

  // Flush start timer -> schedules fallback timer for 'x'
  const flushNextTimeout = async () => {
    const first = timeouts.entries().next().value as [number, () => void] | undefined;
    if (!first) return false;
    timeouts.delete(first[0]);
    first[1]();
    await Promise.resolve();
    await Promise.resolve();
    return true;
  };

  await flushNextTimeout(); // start delay
  await flushNextTimeout(); // 'x'
  await flushNextTimeout(); // 'y'
  assert.deepEqual(loaded, ['x', 'y']);
  assert.equal(timeouts.size, 0);
});
