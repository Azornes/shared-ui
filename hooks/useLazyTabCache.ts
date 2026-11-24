import {
  startTransition,
  useCallback,
  useDeferredValue,
  useEffect,
  useRef,
  useState,
} from 'react';

export type TabChunkLoaderMap<TTab extends string> = Partial<Record<TTab, () => Promise<unknown>>>;

export interface TabPrefetcher<TTab extends string> {
  prefetch: (tab: TTab) => Promise<void>;
  hasPrefetched: (tab: TTab) => boolean;
  getPrefetchedCount: () => number;
}

export interface TabVisitSchedulerHost {
  setTimeout: (cb: () => void, ms: number) => number;
  clearTimeout: (id: number) => void;
}

export interface ScheduleTabVisitOptions<TTab extends string> {
  tab: TTab;
  alreadyVisited: boolean;
  mountDelayMs?: number;
  onVisit: (tab: TTab) => void;
  host?: TabVisitSchedulerHost;
}

export interface IdleWarmupSchedulerHost {
  setTimeout: (cb: () => void, ms: number) => number;
  clearTimeout: (id: number) => void;
  requestIdleCallback?: (cb: () => void, options?: { timeout: number }) => number;
  cancelIdleCallback?: (id: number) => void;
}

export interface ScheduleIdleWarmupOptions<TTab extends string> {
  order: readonly TTab[];
  prefetch: (tab: TTab) => Promise<unknown>;
  hasPrefetched?: (tab: TTab) => boolean;
  startDelayMs?: number;
  idleTimeoutMs?: number;
  fallbackStepDelayMs?: number;
  host?: IdleWarmupSchedulerHost;
}

/**
 * Schedules marking an unvisited tab as visited.
 * - Already-visited tabs are a no-op (zero dwell delay).
 * - When `mountDelayMs <= 0`, calls `onVisit(tab)` immediately.
 * - When `mountDelayMs > 0`, delays `onVisit(tab)` so rapidly clicking past
 *   unvisited tabs cancels their timer via the returned cleanup function and
 *   never mounts skipped views.
 */
export function scheduleDeferredTabVisit<TTab extends string>({
  tab,
  alreadyVisited,
  mountDelayMs = 0,
  onVisit,
  host,
}: ScheduleTabVisitOptions<TTab>): () => void {
  if (alreadyVisited) {
    return () => {};
  }

  const normalizedDelay =
    Number.isFinite(mountDelayMs) && mountDelayMs > 0 ? Math.floor(mountDelayMs) : 0;

  if (normalizedDelay === 0) {
    onVisit(tab);
    return () => {};
  }

  const resolvedHost: TabVisitSchedulerHost | null =
    host ??
    (typeof window !== 'undefined'
      ? {
          setTimeout: (cb, ms) => window.setTimeout(cb, ms),
          clearTimeout: (id) => window.clearTimeout(id),
        }
      : null);

  if (!resolvedHost) {
    onVisit(tab);
    return () => {};
  }

  let cancelled = false;
  const timerId = resolvedHost.setTimeout(() => {
    if (!cancelled) {
      onVisit(tab);
    }
  }, normalizedDelay);

  return () => {
    cancelled = true;
    resolvedHost.clearTimeout(timerId);
  };
}

/**
 * Resolves which keep-alive tab panel should currently be displayed.
 * Keeps the last visited tab visible while an unvisited target tab waits for
 * its dwell/mount transition, preventing blank viewport flashes.
 */
export function resolveRenderedTab<TTab extends string>(
  deferredActiveTab: TTab,
  lastRenderedVisitedTab: TTab,
  visitedTabs: ReadonlySet<TTab>
): TTab {
  return visitedTabs.has(deferredActiveTab) ? deferredActiveTab : lastRenderedVisitedTab;
}

/**
 * Creates an idempotent per-tab chunk prefetcher that deduplicates concurrent
 * or repeated loads and automatically clears a failed entry so it can retry later.
 */
export function createTabPrefetcher<TTab extends string>(
  loaders: TabChunkLoaderMap<TTab>,
  cache: Set<TTab> = new Set<TTab>()
): TabPrefetcher<TTab> {
  return {
    prefetch(tab: TTab): Promise<void> {
      const loader = loaders[tab];
      if (!loader || cache.has(tab)) {
        return Promise.resolve();
      }
      cache.add(tab);
      return Promise.resolve(loader())
        .then(() => undefined)
        .catch(() => {
          cache.delete(tab);
        });
    },
    hasPrefetched(tab: TTab): boolean {
      return cache.has(tab);
    },
    getPrefetchedCount(): number {
      return cache.size;
    },
  };
}

/**
 * Schedules sequential background chunk warm-up across browser idle slices
 * (`requestIdleCallback` with a `setTimeout` fallback). Returns a cleanup function
 * that cancels all pending timers/idle callbacks.
 */
export function scheduleIdleTabWarmup<TTab extends string>({
  order,
  prefetch,
  hasPrefetched,
  startDelayMs = 350,
  idleTimeoutMs = 2000,
  fallbackStepDelayMs = 160,
  host,
}: ScheduleIdleWarmupOptions<TTab>): () => void {
  const resolvedHost: IdleWarmupSchedulerHost | null =
    host ??
    (typeof window !== 'undefined'
      ? {
          setTimeout: (cb, ms) => window.setTimeout(cb, ms),
          clearTimeout: (id) => window.clearTimeout(id),
          requestIdleCallback:
            typeof window.requestIdleCallback === 'function'
              ? (cb, opts) => window.requestIdleCallback(cb, opts)
              : undefined,
          cancelIdleCallback:
            typeof window.cancelIdleCallback === 'function'
              ? (id) => window.cancelIdleCallback(id)
              : undefined,
        }
      : null);

  if (!resolvedHost || order.length === 0) {
    return () => {};
  }

  let cancelled = false;
  let startTimerId: number | null = null;
  let stepTimerId: number | null = null;
  let idleId: number | null = null;
  let idx = 0;

  const scheduleNext = () => {
    if (cancelled) return;
    while (idx < order.length && hasPrefetched?.(order[idx])) {
      idx += 1;
    }
    if (idx >= order.length) return;
    const nextTab = order[idx];
    idx += 1;

    const runStep = () => {
      if (cancelled) return;
      void Promise.resolve(prefetch(nextTab)).finally(() => {
        if (!cancelled) {
          scheduleNext();
        }
      });
    };

    if (resolvedHost.requestIdleCallback) {
      idleId = resolvedHost.requestIdleCallback(runStep, { timeout: idleTimeoutMs });
    } else {
      stepTimerId = resolvedHost.setTimeout(runStep, fallbackStepDelayMs);
    }
  };

  startTimerId = resolvedHost.setTimeout(scheduleNext, startDelayMs);

  return () => {
    cancelled = true;
    if (startTimerId !== null) resolvedHost.clearTimeout(startTimerId);
    if (stepTimerId !== null) resolvedHost.clearTimeout(stepTimerId);
    if (idleId !== null && resolvedHost.cancelIdleCallback) {
      resolvedHost.cancelIdleCallback(idleId);
    }
  };
}

export interface UseLazyTabCacheOptions<TTab extends string> {
  /** Currently active tab ID */
  activeTab: TTab;
  /** Map of lazy tab IDs to async chunk loader functions */
  loaders?: TabChunkLoaderMap<TTab>;
  /** Ordered list of tab IDs to warm up sequentially during browser idle slices */
  idleOrder?: readonly TTab[];
  /** Delay in ms before starting idle warm-up after mount (default: 350) */
  idleStartDelayMs?: number;
  /** Timeout in ms passed to requestIdleCallback (default: 2000) */
  idleTimeoutMs?: number;
  /** Fallback setTimeout delay in ms when requestIdleCallback is unavailable (default: 160) */
  fallbackStepDelayMs?: number;
  /** Enable or disable background idle warm-up (default: true) */
  enableIdleWarmup?: boolean;
  /** Optional shared cache Set so prefetched state persists across component remounts */
  prefetchedCache?: Set<TTab>;
  /**
   * Optional dwell delay (in ms) before mounting an *unvisited* tab.
   * When > 0, rapidly clicking past unvisited tabs cancels their mount timers
   * so intermediate views are never mounted. Already-visited tabs switch
   * immediately with 0 ms dwell delay. (default: 0)
   */
  mountDelayMs?: number;
}

export interface UseLazyTabCacheResult<TTab extends string> {
  /** Set of tabs visited so far (for keep-alive rendering with per-tab Suspense) */
  visitedTabs: ReadonlySet<TTab>;
  /** Convenience helper equivalent to `visitedTabs.has(tab)` */
  hasVisited: (tab: TTab) => boolean;
  /** Idempotent tab chunk prefetcher (safe to pass to `onPrefetchNav` / `onPrefetchTab`) */
  prefetchTab: (tab: TTab) => Promise<void>;
  /**
   * Concurrent, interruptible tab ID to drive `KeepAliveTabPanel`'s `active` prop.
   * Trails `activeTab` via `useDeferredValue` and holds on the last visited tab
   * while an unvisited target tab waits for `mountDelayMs`, keeping sidebar clicks
   * responsive and preventing blank viewport flashes.
   */
  renderedTab: TTab;
  /** True while `activeTab` has not yet committed as `renderedTab` */
  isTabPending: boolean;
}

/**
 * Manages non-blocking keep-alive tab mounting (`startTransition`), interruptible
 * deferred tab rendering (`useDeferredValue`), optional pass-through mount dwell,
 * on-demand prefetching, and sequential idle chunk warm-up.
 */
export function useLazyTabCache<TTab extends string>({
  activeTab,
  loaders,
  idleOrder,
  idleStartDelayMs = 350,
  idleTimeoutMs = 2000,
  fallbackStepDelayMs = 160,
  enableIdleWarmup = true,
  prefetchedCache,
  mountDelayMs = 0,
}: UseLazyTabCacheOptions<TTab>): UseLazyTabCacheResult<TTab> {
  const [visitedTabs, setVisitedTabs] = useState<Set<TTab>>(() => new Set<TTab>([activeTab]));
  const [lastRenderedVisitedTab, setLastRenderedVisitedTab] = useState<TTab>(activeTab);
  const [internalCache] = useState<Set<TTab>>(() => new Set<TTab>());
  const cacheSet = prefetchedCache ?? internalCache;

  const deferredActiveTab = useDeferredValue(activeTab);
  const renderedTab = resolveRenderedTab(deferredActiveTab, lastRenderedVisitedTab, visitedTabs);
  const isTabPending = activeTab !== renderedTab;

  const loadersRef = useRef<TabChunkLoaderMap<TTab> | undefined>(loaders);
  const idleOrderRef = useRef<readonly TTab[] | undefined>(idleOrder);

  useEffect(() => {
    loadersRef.current = loaders;
  }, [loaders]);

  useEffect(() => {
    idleOrderRef.current = idleOrder;
  }, [idleOrder]);

  useEffect(() => {
    if (visitedTabs.has(deferredActiveTab) && lastRenderedVisitedTab !== deferredActiveTab) {
      setLastRenderedVisitedTab(deferredActiveTab);
    }
  }, [deferredActiveTab, lastRenderedVisitedTab, visitedTabs]);

  const prefetchTab = useCallback(
    (tab: TTab): Promise<void> => {
      const loader = loadersRef.current?.[tab];
      if (!loader || cacheSet.has(tab)) {
        return Promise.resolve();
      }
      cacheSet.add(tab);
      return Promise.resolve(loader())
        .then(() => undefined)
        .catch(() => {
          cacheSet.delete(tab);
        });
    },
    [cacheSet]
  );

  useEffect(() => {
    return scheduleDeferredTabVisit({
      tab: activeTab,
      alreadyVisited: visitedTabs.has(activeTab),
      mountDelayMs,
      onVisit: (tabToVisit) => {
        void prefetchTab(tabToVisit);
        startTransition(() => {
          setVisitedTabs((prev) => {
            if (prev.has(tabToVisit)) return prev;
            const next = new Set(prev);
            next.add(tabToVisit);
            return next;
          });
        });
      },
    });
  }, [activeTab, mountDelayMs, prefetchTab, visitedTabs]);

  const idleOrderKey = idleOrder ? idleOrder.join('\0') : '';

  useEffect(() => {
    const order = idleOrderRef.current;
    if (!enableIdleWarmup || !order || order.length === 0) return;

    return scheduleIdleTabWarmup({
      order,
      prefetch: prefetchTab,
      hasPrefetched: (tab) => cacheSet.has(tab),
      startDelayMs: idleStartDelayMs,
      idleTimeoutMs,
      fallbackStepDelayMs,
    });
  }, [
    cacheSet,
    enableIdleWarmup,
    fallbackStepDelayMs,
    idleOrderKey,
    idleStartDelayMs,
    idleTimeoutMs,
    prefetchTab,
  ]);

  const hasVisited = useCallback((tab: TTab) => visitedTabs.has(tab), [visitedTabs]);

  return {
    visitedTabs,
    hasVisited,
    prefetchTab,
    renderedTab,
    isTabPending,
  };
}
