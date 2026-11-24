import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createTabPrefetcher,
  resolveRenderedTab,
  scheduleDeferredTabVisit,
  scheduleIdleTabWarmup,
  type IdleWarmupSchedulerHost,
  type TabVisitSchedulerHost,
} from './useLazyTabCache.ts';
import { buildSidebarMeasurementKey } from '../utils/sidebarDrag.ts';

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

test('scheduleDeferredTabVisit skips intermediate unvisited tabs during rapid clicking', () => {
  const scheduled = new Map<number, { cb: () => void; ms: number }>();
  let nextId = 1;

  const host: TabVisitSchedulerHost = {
    setTimeout(cb, ms) {
      const id = nextId++;
      scheduled.set(id, { cb, ms });
      return id;
    },
    clearTimeout(id) {
      scheduled.delete(id);
    },
  };

  const visited: string[] = [];

  // Rapid clicks: control -> agents -> projects -> history within < 65ms
  const cancelControl = scheduleDeferredTabVisit({
    tab: 'control',
    alreadyVisited: false,
    mountDelayMs: 65,
    onVisit: (tab) => visited.push(tab),
    host,
  });
  assert.equal(scheduled.size, 1);
  cancelControl();
  assert.equal(scheduled.size, 0);

  const cancelAgents = scheduleDeferredTabVisit({
    tab: 'agents',
    alreadyVisited: false,
    mountDelayMs: 65,
    onVisit: (tab) => visited.push(tab),
    host,
  });
  cancelAgents();

  const cancelProjects = scheduleDeferredTabVisit({
    tab: 'projects',
    alreadyVisited: false,
    mountDelayMs: 65,
    onVisit: (tab) => visited.push(tab),
    host,
  });
  cancelProjects();

  scheduleDeferredTabVisit({
    tab: 'history',
    alreadyVisited: false,
    mountDelayMs: 65,
    onVisit: (tab) => visited.push(tab),
    host,
  });

  assert.equal(visited.length, 0);
  assert.equal(scheduled.size, 1);

  const [timerId, entry] = Array.from(scheduled.entries())[0];
  assert.equal(entry.ms, 65);
  scheduled.delete(timerId);
  entry.cb();

  // Only the final tab that settled was visited/mounted
  assert.deepEqual(visited, ['history']);
});

test('scheduleDeferredTabVisit is immediate for mountDelayMs=0 and a no-op for already visited tabs', () => {
  const scheduled = new Map<number, () => void>();
  let nextId = 1;

  const host: TabVisitSchedulerHost = {
    setTimeout(cb) {
      const id = nextId++;
      scheduled.set(id, cb);
      return id;
    },
    clearTimeout(id) {
      scheduled.delete(id);
    },
  };

  const visited: string[] = [];

  scheduleDeferredTabVisit({
    tab: 'dashboard',
    alreadyVisited: true,
    mountDelayMs: 65,
    onVisit: (tab) => visited.push(tab),
    host,
  });
  assert.equal(scheduled.size, 0);
  assert.deepEqual(visited, []);

  scheduleDeferredTabVisit({
    tab: 'settings',
    alreadyVisited: false,
    mountDelayMs: 0,
    onVisit: (tab) => visited.push(tab),
    host,
  });
  assert.equal(scheduled.size, 0);
  assert.deepEqual(visited, ['settings']);
});

test('resolveRenderedTab holds last visited tab until unvisited target joins visitedTabs', () => {
  const visited = new Set<'dashboard' | 'projects' | 'history'>(['dashboard']);

  assert.equal(resolveRenderedTab('projects', 'dashboard', visited), 'dashboard');

  visited.add('projects');
  assert.equal(resolveRenderedTab('projects', 'dashboard', visited), 'projects');
  assert.equal(resolveRenderedTab('history', 'projects', visited), 'projects');
});

test('buildSidebarMeasurementKey stays identical across navItems array recreations with same labels and badges', () => {
  const key1 = buildSidebarMeasurementKey([
    { id: 'dashboard', label: 'Dashboard', badge: 2 },
    { id: 'projects', label: 'Projects', badge: null },
  ]);
  const key2 = buildSidebarMeasurementKey([
    { id: 'dashboard', label: 'Dashboard', badge: 2 },
    { id: 'projects', label: 'Projects', badge: undefined },
  ]);
  const key3 = buildSidebarMeasurementKey([
    { id: 'dashboard', label: 'Dashboard', badge: 3 },
    { id: 'projects', label: 'Projects', badge: null },
  ]);

  assert.equal(key1, key2);
  assert.notEqual(key1, key3);
});
