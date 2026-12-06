import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

export const CHUNK_RELOAD_STORAGE_KEY = 'shared_ui_chunk_reload_ts';
export const CHUNK_RELOAD_COOLDOWN_MS = 15_000;

export interface ImportRetryOptions {
  label?: string;
  maxRetries?: number;
  retryDelaysMs?: number[];
  reloadPath?: string;
  allowPageReload?: boolean;
  onRetry?: (attempt: number, error: unknown) => void;
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null;
  triggerReload?: () => void;
  now?: () => number;
  isDev?: boolean;
  sleep?: (ms: number) => Promise<void>;
}

const CHUNK_ERROR_PATTERNS = [
  'failed to fetch dynamically imported module',
  'importing a module script failed',
  'error loading dynamically imported module',
  'loading chunk',
  'loading css chunk',
  'unable to preload css',
  'outdated optimize dep',
];

export function isChunkLoadError(error: unknown): boolean {
  const message =
    error instanceof Error
      ? `${error.name} ${error.message}`
      : typeof error === 'string'
        ? error
        : '';
  const normalized = message.toLowerCase();
  return CHUNK_ERROR_PATTERNS.some((pattern) => normalized.includes(pattern));
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getSafeSessionStorage(
  customStorage?: Pick<Storage, 'getItem' | 'setItem'> | null
): Pick<Storage, 'getItem' | 'setItem'> | null {
  if (customStorage !== undefined) return customStorage;
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function getDefaultReload(customReload?: () => void): (() => void) | null {
  if (customReload) return customReload;
  if (typeof window === 'undefined') return null;
  return () => window.location.reload();
}

function isDevRuntime(override?: boolean): boolean {
  if (override !== undefined) return override;
  try {
    return Boolean((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV);
  } catch {
    return false;
  }
}

export async function importWithRetry<T>(
  loader: () => Promise<T>,
  options: ImportRetryOptions = {}
): Promise<T> {
  const {
    maxRetries = 3,
    retryDelaysMs = [150, 350, 700],
    reloadPath,
    allowPageReload = true,
    onRetry,
    now = Date.now,
    sleep = defaultSleep,
  } = options;

  const devMode = isDevRuntime(options.isDev);
  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await loader();
    } catch (error) {
      lastError = error;
      if (!isChunkLoadError(error) || attempt >= maxRetries) {
        break;
      }

      onRetry?.(attempt + 1, error);
      const delay = retryDelaysMs[attempt] ?? retryDelaysMs[retryDelaysMs.length - 1] ?? 300;
      await sleep(delay);

      if (devMode && reloadPath && attempt >= 1 && typeof fetch === 'function') {
        try {
          await fetch(reloadPath, { cache: 'reload' });
        } catch {
          // Ignore cache-refresh network errors
        }
      }
    }
  }

  if (allowPageReload && isChunkLoadError(lastError)) {
    const reloadFn = getDefaultReload(options.triggerReload);
    if (reloadFn) {
      const storage = getSafeSessionStorage(options.storage);
      let canAutoReload = true;
      const currentTime = now();

      if (storage) {
        try {
          const prevRaw = storage.getItem(CHUNK_RELOAD_STORAGE_KEY);
          const prevTs = prevRaw ? Number(prevRaw) : NaN;
          if (Number.isFinite(prevTs) && currentTime - prevTs < CHUNK_RELOAD_COOLDOWN_MS) {
            canAutoReload = false;
          } else {
            storage.setItem(CHUNK_RELOAD_STORAGE_KEY, String(currentTime));
          }
        } catch {
          canAutoReload = false;
        }
      }

      if (canAutoReload) {
        reloadFn();
        return new Promise<T>(() => {});
      }
    }
  }

  throw lastError;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
  options?: ImportRetryOptions
): LazyExoticComponent<T> {
  return lazy(() => importWithRetry(factory, options));
}
