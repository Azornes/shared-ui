import { logger } from '../services/logger.ts';

export const DEFAULT_VERSION_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
export const DEFAULT_VERSION_FAILURE_RETRY_MS = 5 * 60 * 1000; // 5 minutes
export const DEFAULT_VERSION_REQUEST_TIMEOUT_MS = 5000;
export const DEFAULT_VERSION_PRIMARY_MAX_ATTEMPTS = 3;

export type ResourceVersionStatus =
  | 'idle'
  | 'checking'
  | 'current'
  | 'update_available'
  | 'unavailable';

export type VersionManifestFormat = 'auto' | 'json' | 'toml' | 'text' | 'github-tags';

export interface VersionCheckSource {
  /** Human-readable name used in diagnostic logs */
  name: string;
  /** Remote URL to fetch */
  url: string;
  /** How to parse the HTTP response body */
  format?: VersionManifestFormat;
  /** Number of retry attempts for this source (defaults to 1, primary raw manifests default to 3) */
  maxAttempts?: number;
  /** Optional custom response parser returning a version string or empty string */
  parseResponse?: (text: string) => string;
}

export interface ResourceVersionCheckConfig {
  /** Optional explicit cache key (defaults to href) */
  cacheKey?: string;
  /** Primary raw manifest URLs (e.g. raw.githubusercontent.com/.../package.json, tauri.conf.json, pyproject.toml) */
  rawManifestUrls?: readonly string[];
  /** Explicit GitHub repository slug ("owner/repo") if different from href */
  githubRepo?: string;
  /** Optional URL opened when user clicks an available update badge */
  releaseUrl?: string;
  /** Optional extra or fully custom sources evaluated before GitHub API fallbacks */
  sources?: readonly VersionCheckSource[];
  /** Optional custom async fallback resolver (e.g. custom registry or backend check) */
  fallbackCheck?: (signal: AbortSignal) => Promise<string | null>;
  /** Override per-request timeout in ms (default: 5000) */
  timeoutMs?: number;
  /** Override primary manifest retry count (default: 3) */
  maxAttempts?: number;
  /** Override successful-result cache TTL in ms (default: 6h) */
  cacheTtlMs?: number;
  /** Override failure retry cooldown in ms (default: 5m) */
  failureRetryMs?: number;
}

export interface ResourceVersionCheckTarget {
  /** Unique stable key for this resource (typically link.href) */
  key: string;
  /** Human-readable label for logs */
  label: string;
  /** Resource link URL */
  href: string;
  /** Currently installed version string */
  currentVersion: string;
  /** Optional version check configuration */
  config?: ResourceVersionCheckConfig;
}

export interface ResourceVersionCheckResult {
  key: string;
  status: Exclude<ResourceVersionStatus, 'idle' | 'checking'>;
  currentVersion: string;
  latestVersion: string | null;
  checkedAt: number;
  releaseUrl: string;
  sourceUrl?: string;
  fromCache: boolean;
}

export type VersionFetchLike = (
  input: string,
  init?: RequestInit
) => Promise<{
  ok: boolean;
  status: number;
  text: () => Promise<string>;
}>;

export interface ResourceVersionCheckerOptions {
  fetchImpl?: VersionFetchLike;
  now?: () => number;
  defaultCacheTtlMs?: number;
  defaultFailureRetryMs?: number;
  defaultTimeoutMs?: number;
  defaultPrimaryMaxAttempts?: number;
}

export interface ResourceVersionChecker {
  check: (
    target: ResourceVersionCheckTarget,
    options?: { force?: boolean; signal?: AbortSignal }
  ) => Promise<ResourceVersionCheckResult>;
  getCached: (key: string) => { latestVersion: string; checkedAt: number; sourceUrl?: string } | null;
  clearCache: () => void;
}

const GITHUB_NON_REPO_SUBPATHS = new Set([
  'issues',
  'pulls',
  'discussions',
  'wiki',
  'actions',
  'projects',
  'security',
  'pulse',
  'graphs',
  'settings',
  'sponsors',
  'commits',
  'commit',
  'compare',
]);

/**
 * Formats a version string as "vX.Y.Z" (stripping any duplicate leading "v").
 * Returns an empty string when input is blank.
 */
export function formatVersionTag(version?: string | null): string {
  const clean = String(version ?? '').trim().replace(/^v+/i, '');
  return clean ? `v${clean}` : '';
}

/**
 * Extracts numeric version segments for deterministic ordering (mirrors CMR _version_sort_key).
 * Example: "v3.10.2-beta.1" -> [3, 10, 2, 1].
 */
export function parseVersionTuple(version?: string | null): number[] {
  const matches = String(version ?? '').match(/\d+/g);
  if (!matches) return [];
  return matches.map((part) => Number.parseInt(part, 10));
}

function splitVersionParts(version?: string | null): { core: number[]; prerelease: string[] } {
  const cleaned = String(version ?? '')
    .trim()
    .replace(/^v+/i, '')
    .split('+')[0];
  if (!cleaned) return { core: [], prerelease: [] };

  const dashIdx = cleaned.indexOf('-');
  const coreRaw = dashIdx >= 0 ? cleaned.slice(0, dashIdx) : cleaned;
  const preRaw = dashIdx >= 0 ? cleaned.slice(dashIdx + 1).trim() : '';

  const core = parseVersionTuple(coreRaw);
  const prerelease = preRaw
    ? preRaw
        .split('.')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
  return { core, prerelease };
}

/**
 * Compares two version strings numerically with SemVer prerelease precedence.
 * Stable releases sort higher than prereleases of the same core version
 * (e.g. "1.9.0" > "1.9.0-rc.1" > "1.9.0-beta.10" > "1.9.0-beta.2").
 * Returns -1 if a < b, 0 if equal, 1 if a > b.
 */
export function compareVersionStrings(a?: string | null, b?: string | null): number {
  const parsedA = splitVersionParts(a);
  const parsedB = splitVersionParts(b);
  const len = Math.max(parsedA.core.length, parsedB.core.length);
  for (let i = 0; i < len; i++) {
    const partA = parsedA.core[i] ?? 0;
    const partB = parsedB.core[i] ?? 0;
    if (partA < partB) return -1;
    if (partA > partB) return 1;
  }

  const preA = parsedA.prerelease;
  const preB = parsedB.prerelease;
  if (preA.length === 0 && preB.length === 0) return 0;
  if (preA.length === 0) return 1;
  if (preB.length === 0) return -1;

  const preLen = Math.max(preA.length, preB.length);
  for (let i = 0; i < preLen; i++) {
    const segA = preA[i];
    const segB = preB[i];
    if (segA === undefined) return -1;
    if (segB === undefined) return 1;
    const numA = /^\d+$/.test(segA) ? Number.parseInt(segA, 10) : null;
    const numB = /^\d+$/.test(segB) ? Number.parseInt(segB, 10) : null;
    if (numA !== null && numB !== null) {
      if (numA < numB) return -1;
      if (numA > numB) return 1;
    } else if (numA !== null) {
      return -1;
    } else if (numB !== null) {
      return 1;
    } else {
      const cmp = segA.localeCompare(segB, undefined, { sensitivity: 'base' });
      if (cmp < 0) return -1;
      if (cmp > 0) return 1;
    }
  }
  return 0;
}

/**
 * Resolves the status comparing currently installed version against remote latest version.
 */
export function resolveVersionStatus(
  currentVersion?: string | null,
  latestVersion?: string | null
): Exclude<ResourceVersionStatus, 'idle' | 'checking'> {
  const cleanLatest = String(latestVersion ?? '').trim();
  const latestTuple = parseVersionTuple(cleanLatest);
  if (!cleanLatest || latestTuple.length === 0) {
    return 'unavailable';
  }
  const currentTuple = parseVersionTuple(currentVersion);
  if (currentTuple.length > 0 && compareVersionStrings(currentVersion, cleanLatest) < 0) {
    return 'update_available';
  }
  return 'current';
}

/**
 * Extracts a GitHub { owner, repo } pair from a repository URL.
 * Skips auxiliary subpages like /issues, /pulls, /discussions unless explicitly configured.
 */
export function extractGitHubRepo(url?: string): { owner: string; repo: string } | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.toLowerCase();
    if (host !== 'github.com' && host !== 'www.github.com') return null;
    const segments = parsed.pathname
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean);
    if (segments.length < 2) return null;
    if (segments.length >= 3 && GITHUB_NON_REPO_SUBPATHS.has(segments[2].toLowerCase())) {
      return null;
    }
    const owner = segments[0];
    const repo = segments[1].replace(/\.git$/i, '');
    if (!owner || !repo) return null;
    return { owner, repo };
  } catch {
    return null;
  }
}

function parseGitHubRepoSlug(slug?: string): { owner: string; repo: string } | null {
  if (!slug) return null;
  const trimmed = slug.trim().replace(/^https?:\/\/(www\.)?github\.com\//i, '').replace(/\.git$/i, '');
  const parts = trimmed.split('/').filter(Boolean);
  if (parts.length < 2) return null;
  return { owner: parts[0], repo: parts[1] };
}

/**
 * Extracts a semantic version string from JSON (package.json, tauri.conf.json, GitHub release API),
 * TOML (pyproject.toml, Cargo.toml), GitHub tags list, or plain text.
 */
export function extractVersionFromManifest(
  rawText: string,
  format: VersionManifestFormat = 'auto'
): string {
  const text = String(rawText ?? '').trim();
  if (!text) return '';

  if (format === 'github-tags') {
    try {
      const parsed = JSON.parse(text) as unknown;
      if (!Array.isArray(parsed)) return '';
      let bestVersion = '';
      for (const item of parsed) {
        if (!item || typeof item !== 'object') continue;
        const name = String((item as { name?: unknown }).name ?? '').trim();
        if (!name || parseVersionTuple(name).length === 0) continue;
        if (!bestVersion || compareVersionStrings(bestVersion, name) < 0) {
          bestVersion = name;
        }
      }
      return bestVersion.replace(/^v+/i, '');
    } catch {
      return '';
    }
  }

  if (format === 'json' || (format === 'auto' && (text.startsWith('{') || text.startsWith('[')))) {
    try {
      const parsed = JSON.parse(text) as Record<string, unknown>;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const pkgObj =
          parsed.package && typeof parsed.package === 'object'
            ? (parsed.package as Record<string, unknown>)
            : null;
        const infoObj =
          parsed.info && typeof parsed.info === 'object'
            ? (parsed.info as Record<string, unknown>)
            : null;
        const crateObj =
          parsed.crate && typeof parsed.crate === 'object'
            ? (parsed.crate as Record<string, unknown>)
            : null;
        const distTagsObj =
          parsed['dist-tags'] && typeof parsed['dist-tags'] === 'object'
            ? (parsed['dist-tags'] as Record<string, unknown>)
            : null;

        const candidates: unknown[] = [
          parsed.version,
          parsed.tag_name,
          pkgObj?.version,
          crateObj?.max_stable_version,
          crateObj?.newest_version,
          infoObj?.version,
          distTagsObj?.latest,
          typeof parsed.name === 'string' && parseVersionTuple(parsed.name).length > 0
            ? parsed.name
            : '',
        ];

        for (const candidate of candidates) {
          if (typeof candidate !== 'string') continue;
          const cleaned = candidate.trim().replace(/^v+/i, '');
          if (cleaned && parseVersionTuple(cleaned).length > 0) {
            return cleaned;
          }
        }
      }
    } catch {
      if (format === 'json') return '';
    }
  }

  if (format === 'toml' || format === 'auto') {
    const match = text.match(/^\s*version\s*=\s*["']([^"']+)["']\s*$/m);
    if (match?.[1]) {
      const cleaned = match[1].trim().replace(/^v+/i, '');
      if (parseVersionTuple(cleaned).length > 0) {
        return cleaned;
      }
    }
    if (format === 'toml') return '';
  }

  if (format === 'text' || format === 'auto') {
    for (const token of text.slice(0, 8192).split(/\s+/)) {
      const tokenMatch = /^v?(\d{1,10}\.\d{1,10}(?:\.\d{1,10})?(?:[-+][0-9A-Za-z.-]{1,64})?)/.exec(token);
      if (tokenMatch?.[1]) {
        return tokenMatch[1].trim();
      }
    }
  }

  return '';
}

function inferManifestFormat(url: string): VersionManifestFormat {
  const cleanUrl = url.split('?')[0].toLowerCase();
  if (cleanUrl.endsWith('.json')) return 'json';
  if (cleanUrl.endsWith('.toml')) return 'toml';
  return 'auto';
}

/**
 * Builds the ordered remote version check source list for a resource:
 * 1. Explicit custom sources / raw GitHub manifest URLs (default 3 attempts each)
 * 2. GitHub Releases API fallback (1 attempt)
 * 3. GitHub Tags API fallback (1 attempt)
 */
export function buildDefaultVersionSources(
  href: string,
  config?: ResourceVersionCheckConfig,
  defaultPrimaryMaxAttempts = DEFAULT_VERSION_PRIMARY_MAX_ATTEMPTS
): VersionCheckSource[] {
  const sources: VersionCheckSource[] = [];
  const primaryAttempts = config?.maxAttempts ?? defaultPrimaryMaxAttempts;

  if (config?.rawManifestUrls) {
    for (const url of config.rawManifestUrls) {
      if (!url.trim()) continue;
      sources.push({
        name: 'GitHub raw manifest',
        url: url.trim(),
        format: inferManifestFormat(url),
        maxAttempts: primaryAttempts,
      });
    }
  }

  if (config?.sources) {
    for (const source of config.sources) {
      if (!source.url.trim()) continue;
      sources.push({
        ...source,
        maxAttempts: source.maxAttempts ?? primaryAttempts,
      });
    }
  }

  const repo = parseGitHubRepoSlug(config?.githubRepo) ?? extractGitHubRepo(href);
  if (repo) {
    sources.push({
      name: 'GitHub Releases API',
      url: `https://api.github.com/repos/${repo.owner}/${repo.repo}/releases/latest`,
      format: 'json',
      maxAttempts: 1,
    });
    sources.push({
      name: 'GitHub Tags API',
      url: `https://api.github.com/repos/${repo.owner}/${repo.repo}/tags?per_page=10`,
      format: 'github-tags',
      maxAttempts: 1,
    });
  }

  return sources;
}

/**
 * Returns true if a resource has a current version and at least one checkable remote source.
 */
export function isResourceVersionCheckable(
  href: string,
  version?: string,
  versionCheck?: boolean | ResourceVersionCheckConfig
): boolean {
  if (versionCheck === false) return false;
  if (!version || parseVersionTuple(version).length === 0) return false;
  const config = typeof versionCheck === 'object' ? versionCheck : undefined;
  if (config?.fallbackCheck) return true;
  return buildDefaultVersionSources(href, config).length > 0;
}

interface CacheEntry {
  latestVersion: string;
  checkedAt: number;
  sourceUrl?: string;
}

async function fetchWithTimeout(
  fetchImpl: VersionFetchLike,
  url: string,
  timeoutMs: number,
  externalSignal?: AbortSignal
): Promise<{ ok: boolean; status: number; text: () => Promise<string> }> {
  const controller = new AbortController();
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchImpl(url, {
      method: 'GET',
      cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json, application/json, text/plain, */*',
      },
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

/**
 * Creates a CMR-style resource version checker with:
 * - Multi-source fallback chain (raw GitHub manifest with retries -> GitHub Releases -> GitHub Tags -> custom fallback)
 * - 6h in-memory TTL cache for successful checks ONLY (failed checks are never cached)
 * - 5-minute automatic failure backoff (bypassable via force: true)
 * - Concurrent request deduplication per resource key
 */
export function createResourceVersionChecker(
  options: ResourceVersionCheckerOptions = {}
): ResourceVersionChecker {
  const fetchImpl: VersionFetchLike =
    options.fetchImpl ??
    ((input, init) => {
      if (typeof globalThis.fetch !== 'function') {
        return Promise.reject(new Error('Fetch API is unavailable in this environment'));
      }
      return globalThis.fetch(input, init);
    });
  const now = options.now ?? (() => Date.now());
  const defaultCacheTtlMs = options.defaultCacheTtlMs ?? DEFAULT_VERSION_CACHE_TTL_MS;
  const defaultFailureRetryMs = options.defaultFailureRetryMs ?? DEFAULT_VERSION_FAILURE_RETRY_MS;
  const defaultTimeoutMs = options.defaultTimeoutMs ?? DEFAULT_VERSION_REQUEST_TIMEOUT_MS;
  const defaultPrimaryMaxAttempts =
    options.defaultPrimaryMaxAttempts ?? DEFAULT_VERSION_PRIMARY_MAX_ATTEMPTS;

  const successCache = new Map<string, CacheEntry>();
  const failureTimestamps = new Map<string, number>();
  const inFlight = new Map<
    string,
    { promise: Promise<ResourceVersionCheckResult>; signal?: AbortSignal }
  >();

  const check = async (
    target: ResourceVersionCheckTarget,
    checkOptions: { force?: boolean; signal?: AbortSignal } = {}
  ): Promise<ResourceVersionCheckResult> => {
    const force = Boolean(checkOptions.force);
    const cacheKey = target.config?.cacheKey || target.key;
    const cacheTtlMs = target.config?.cacheTtlMs ?? defaultCacheTtlMs;
    const failureRetryMs = target.config?.failureRetryMs ?? defaultFailureRetryMs;
    const timeoutMs = target.config?.timeoutMs ?? defaultTimeoutMs;
    const releaseUrl = target.config?.releaseUrl || target.href;
    const currentNow = now();

    if (!force) {
      const cached = successCache.get(cacheKey);
      if (cached && currentNow - cached.checkedAt < cacheTtlMs) {
        return {
          key: target.key,
          status: resolveVersionStatus(target.currentVersion, cached.latestVersion),
          currentVersion: target.currentVersion,
          latestVersion: cached.latestVersion,
          checkedAt: cached.checkedAt,
          releaseUrl,
          sourceUrl: cached.sourceUrl,
          fromCache: true,
        };
      }

      const failedAt = failureTimestamps.get(cacheKey);
      if (failedAt !== undefined && currentNow - failedAt < failureRetryMs) {
        return {
          key: target.key,
          status: 'unavailable',
          currentVersion: target.currentVersion,
          latestVersion: null,
          checkedAt: failedAt,
          releaseUrl,
          fromCache: false,
        };
      }

      const pending = inFlight.get(cacheKey);
      if (pending && !pending.signal?.aborted) {
        return pending.promise;
      }
    }

    const runPromise = (async (): Promise<ResourceVersionCheckResult> => {
      const sources = buildDefaultVersionSources(
        target.href,
        target.config,
        defaultPrimaryMaxAttempts
      );

      let latestVersion = '';
      let matchedSourceUrl: string | undefined;

      for (const source of sources) {
        if (checkOptions.signal?.aborted) break;
        const attempts = Math.max(1, source.maxAttempts ?? 1);
        for (let attempt = 1; attempt <= attempts; attempt++) {
          if (checkOptions.signal?.aborted) break;
          try {
            const response = await fetchWithTimeout(
              fetchImpl,
              source.url,
              timeoutMs,
              checkOptions.signal
            );
            if (!response.ok) {
              logger.debug(
                'VersionCheck',
                `${target.label} (${source.name}) attempt ${attempt}/${attempts} failed: HTTP ${response.status}`
              );
              // Do not hammer 404/403/401 endpoints on retries when clearly missing/private/rate-limited
              if (response.status === 404 || response.status === 403 || response.status === 401) {
                break;
              }
              continue;
            }
            const bodyText = await response.text();
            const parsed = source.parseResponse
              ? String(source.parseResponse(bodyText) ?? '').trim().replace(/^v+/i, '')
              : extractVersionFromManifest(bodyText, source.format ?? 'auto');
            if (parsed && parseVersionTuple(parsed).length > 0) {
              latestVersion = parsed;
              matchedSourceUrl = source.url;
              logger.debug(
                'VersionCheck',
                `${target.label} (${source.name}) resolved v${latestVersion} on attempt ${attempt}/${attempts}`
              );
              break;
            }
          } catch (err) {
            if (checkOptions.signal?.aborted) break;
            logger.debug(
              'VersionCheck',
              `${target.label} (${source.name}) attempt ${attempt}/${attempts} error: ${String(err)}`
            );
          }
        }
        if (latestVersion) break;
      }

      if (!latestVersion && target.config?.fallbackCheck && !checkOptions.signal?.aborted) {
        const controller = new AbortController();
        const onExternalAbort = () => controller.abort();
        checkOptions.signal?.addEventListener('abort', onExternalAbort, { once: true });
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
          const fallbackVal = await target.config.fallbackCheck(controller.signal);
          const cleaned = String(fallbackVal ?? '').trim().replace(/^v+/i, '');
          if (cleaned && parseVersionTuple(cleaned).length > 0) {
            latestVersion = cleaned;
            matchedSourceUrl = 'custom-fallback';
          }
        } catch (err) {
          logger.debug('VersionCheck', `${target.label} fallback check failed: ${String(err)}`);
        } finally {
          clearTimeout(timer);
          checkOptions.signal?.removeEventListener('abort', onExternalAbort);
        }
      }

      const checkedAt = now();
      if (latestVersion) {
        successCache.set(cacheKey, {
          latestVersion,
          checkedAt,
          sourceUrl: matchedSourceUrl,
        });
        failureTimestamps.delete(cacheKey);
        return {
          key: target.key,
          status: resolveVersionStatus(target.currentVersion, latestVersion),
          currentVersion: target.currentVersion,
          latestVersion,
          checkedAt,
          releaseUrl,
          sourceUrl: matchedSourceUrl,
          fromCache: false,
        };
      }

      // Do not record failure backoff when cancelled by caller (e.g. component unmount / StrictMode)
      if (!checkOptions.signal?.aborted) {
        // Never cache failed checks as a valid latestVersion; only track failure cooldown timestamp
        failureTimestamps.set(cacheKey, checkedAt);
      }
      return {
        key: target.key,
        status: 'unavailable',
        currentVersion: target.currentVersion,
        latestVersion: null,
        checkedAt,
        releaseUrl,
        fromCache: false,
      };
    })();

    const entry = { promise: runPromise, signal: checkOptions.signal };
    const evictIfCurrent = () => {
      if (inFlight.get(cacheKey) === entry) {
        inFlight.delete(cacheKey);
      }
    };
    inFlight.set(cacheKey, entry);
    checkOptions.signal?.addEventListener('abort', evictIfCurrent, { once: true });
    try {
      return await runPromise;
    } finally {
      checkOptions.signal?.removeEventListener('abort', evictIfCurrent);
      evictIfCurrent();
    }
  };

  return {
    check,
    getCached: (key: string) => {
      const entry = successCache.get(key);
      return entry ? { ...entry } : null;
    },
    clearCache: () => {
      successCache.clear();
      failureTimestamps.clear();
      inFlight.clear();
    },
  };
}

export const defaultResourceVersionChecker = createResourceVersionChecker();
