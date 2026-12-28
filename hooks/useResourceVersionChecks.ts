import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_VERSION_FAILURE_RETRY_MS,
  defaultResourceVersionChecker,
  type ResourceVersionCheckResult,
  type ResourceVersionCheckTarget,
  type ResourceVersionChecker,
  type ResourceVersionStatus,
} from '../utils/versionCheck.ts';

export interface ResourceVersionState {
  status: ResourceVersionStatus;
  latestVersion: string | null;
  checkedAt: number | null;
  releaseUrl: string;
}

export interface ResourceVersionSummary {
  total: number;
  checking: number;
  upToDate: number;
  updatesAvailable: number;
  unavailable: number;
}

export const DEFAULT_VERSION_MAX_FAILURE_RETRIES = 3;

export function computeVersionRetryDelayMs(
  baseDelayMs: number,
  attempt: number,
  maxRetries: number
): number | null {
  if (
    !Number.isFinite(baseDelayMs) ||
    baseDelayMs <= 0 ||
    !Number.isFinite(maxRetries) ||
    maxRetries <= 0 ||
    attempt < 0 ||
    attempt >= maxRetries
  ) {
    return null;
  }
  return baseDelayMs * 2 ** attempt;
}

export interface UseResourceVersionChecksOptions {
  targets: readonly ResourceVersionCheckTarget[];
  enabled?: boolean;
  autoCheck?: boolean;
  checker?: ResourceVersionChecker;
  failureRetryMs?: number;
  maxFailureRetries?: number;
}

export interface UseResourceVersionChecksResult {
  states: Record<string, ResourceVersionState>;
  isCheckingAny: boolean;
  summary: ResourceVersionSummary;
  checkAll: (force?: boolean) => Promise<ResourceVersionCheckResult[]>;
  checkOne: (key: string, force?: boolean) => Promise<ResourceVersionCheckResult | null>;
}

/**
 * React hook that checks remote versions for a list of resources using CMR-style
 * caching (6h on success, never caching failures) and automatic 5-minute retry on failure.
 */
export function useResourceVersionChecks({
  targets,
  enabled = false,
  autoCheck = true,
  checker = defaultResourceVersionChecker,
  failureRetryMs = DEFAULT_VERSION_FAILURE_RETRY_MS,
  maxFailureRetries = DEFAULT_VERSION_MAX_FAILURE_RETRIES,
}: UseResourceVersionChecksOptions): UseResourceVersionChecksResult {
  const [states, setStates] = useState<Record<string, ResourceVersionState>>({});
  const targetsRef = useRef(targets);
  const mountedRef = useRef(true);
  const abortControllersRef = useRef<Map<string, AbortController>>(new Map());
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    targetsRef.current = targets;
  }, [targets]);

  const targetsSignature = useMemo(
    () =>
      targets
        .map(
          (t) =>
            `${t.key}|${t.currentVersion}|${t.href}|${t.config?.githubRepo ?? ''}|${(t.config?.rawManifestUrls ?? []).join(',')}`
        )
        .join(';;'),
    [targets]
  );

  const clearRetryTimer = useCallback(() => {
    if (retryTimerRef.current !== null) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, []);

  const checkTargetInternal = useCallback(
    async (
      target: ResourceVersionCheckTarget,
      force: boolean
    ): Promise<ResourceVersionCheckResult> => {
      const prevController = abortControllersRef.current.get(target.key);
      if (prevController) {
        prevController.abort();
      }
      const controller = new AbortController();
      abortControllersRef.current.set(target.key, controller);

      if (mountedRef.current) {
        setStates((prev) => ({
          ...prev,
          [target.key]: {
            status: 'checking',
            latestVersion: prev[target.key]?.latestVersion ?? null,
            checkedAt: prev[target.key]?.checkedAt ?? null,
            releaseUrl: target.config?.releaseUrl || target.href,
          },
        }));
      }

      const result = await checker.check(target, { force, signal: controller.signal });

      if (abortControllersRef.current.get(target.key) === controller) {
        abortControllersRef.current.delete(target.key);
      }

      if (mountedRef.current && !controller.signal.aborted) {
        setStates((prev) => ({
          ...prev,
          [target.key]: {
            status: result.status,
            latestVersion: result.latestVersion,
            checkedAt: result.checkedAt,
            releaseUrl: result.releaseUrl,
          },
        }));
      }

      return result;
    },
    [checker]
  );

  const scheduleRetryIfNeeded = useCallback(
    function scheduleRetry(failedKeys: readonly string[], attempt = 0) {
      const uniqueFailed = Array.from(new Set(failedKeys));
      clearRetryTimer();
      const delayMs =
        uniqueFailed.length > 0 && mountedRef.current
          ? computeVersionRetryDelayMs(failureRetryMs, attempt, maxFailureRetries)
          : null;
      if (delayMs === null) return;

      retryTimerRef.current = setTimeout(() => {
        retryTimerRef.current = null;
        if (!mountedRef.current) return;
        const failedSet = new Set(uniqueFailed);
        const retryTargets = targetsRef.current.filter((target) => failedSet.has(target.key));
        if (retryTargets.length === 0) return;
        void Promise.all(
          retryTargets.map((target) => checkTargetInternal(target, true))
        ).then((nextResults) => {
          const stillFailed = nextResults
            .filter((r) => r.status === 'unavailable')
            .map((r) => r.key);
          scheduleRetry(stillFailed, attempt + 1);
        });
      }, delayMs);
    },
    [checkTargetInternal, clearRetryTimer, failureRetryMs, maxFailureRetries]
  );

  const checkAll = useCallback(
    async (force = false): Promise<ResourceVersionCheckResult[]> => {
      const currentTargets = targetsRef.current;
      if (currentTargets.length === 0) return [];
      clearRetryTimer();
      const results = await Promise.all(
        currentTargets.map((target) => checkTargetInternal(target, force))
      );
      const failedKeys = results.filter((r) => r.status === 'unavailable').map((r) => r.key);
      scheduleRetryIfNeeded(failedKeys, 0);
      return results;
    },
    [checkTargetInternal, clearRetryTimer, scheduleRetryIfNeeded]
  );

  const checkOne = useCallback(
    async (key: string, force = true): Promise<ResourceVersionCheckResult | null> => {
      const target = targetsRef.current.find((t) => t.key === key);
      if (!target) return null;
      const result = await checkTargetInternal(target, force);
      if (result.status === 'unavailable') {
        scheduleRetryIfNeeded([result.key], 0);
      }
      return result;
    },
    [checkTargetInternal, scheduleRetryIfNeeded]
  );

  useEffect(() => {
    mountedRef.current = true;
    const controllers = abortControllersRef.current;
    return () => {
      mountedRef.current = false;
      clearRetryTimer();
      for (const controller of controllers.values()) {
        controller.abort();
      }
      controllers.clear();
    };
  }, [clearRetryTimer]);

  useEffect(() => {
    if (!enabled || !autoCheck || targets.length === 0) return;
    targetsRef.current = targets;
    void checkAll(false);
    // Re-run only when target identity/versions/sources change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, autoCheck, targetsSignature, checkAll]);

  const summary = useMemo<ResourceVersionSummary>(() => {
    let checking = 0;
    let upToDate = 0;
    let updatesAvailable = 0;
    let unavailable = 0;

    for (const target of targets) {
      const st = states[target.key]?.status ?? 'idle';
      if (st === 'checking') checking += 1;
      else if (st === 'current') upToDate += 1;
      else if (st === 'update_available') updatesAvailable += 1;
      else if (st === 'unavailable') unavailable += 1;
    }

    return {
      total: targets.length,
      checking,
      upToDate,
      updatesAvailable,
      unavailable,
    };
  }, [states, targets]);

  return {
    states,
    isCheckingAny: summary.checking > 0,
    summary,
    checkAll,
    checkOne,
  };
}
