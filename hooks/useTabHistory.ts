import React, { useCallback, useMemo, useState } from 'react';
import type { TopNavigationHistoryEntry } from '../components/TopNavigation.tsx';
import {
  MAX_HISTORY_ENTRIES,
  canGoBackHistory,
  canGoForwardHistory,
  createGenericHistory,
  getBackGenericEntries,
  getForwardGenericEntries,
  goBackGenericHistory,
  goForwardGenericHistory,
  jumpGenericHistoryIndex,
  pushGenericHistory,
  type GenericHistoryState,
} from '../utils/tabHistory.ts';

export interface UseTabHistoryOptions<T> {
  initialLocation: T | (() => T);
  isEqual?: (a: T, b: T) => boolean;
  maxEntries?: number;
  formatLabel?: (location: T) => string;
  getIcon?: (location: T) => React.ReactNode;
}

export interface UseTabHistoryResult<T> {
  state: GenericHistoryState<T>;
  currentLocation: T;
  pushLocation: (next: T) => void;
  canGoBack: boolean;
  canGoForward: boolean;
  onGoBack: () => void;
  onGoForward: () => void;
  onJumpToHistoryIndex: (index: number) => void;
  backEntries: TopNavigationHistoryEntry[];
  forwardEntries: TopNavigationHistoryEntry[];
  /** Ready-to-spread props for <TopNavigation {...topNavProps} /> */
  topNavProps: {
    canGoBack: boolean;
    canGoForward: boolean;
    onGoBack: () => void;
    onGoForward: () => void;
    onJumpToHistoryIndex: (index: number) => void;
    backEntries: TopNavigationHistoryEntry[];
    forwardEntries: TopNavigationHistoryEntry[];
  };
}

export function useTabHistory<T>({
  initialLocation,
  isEqual = (a, b) => a === b,
  maxEntries = MAX_HISTORY_ENTRIES,
  formatLabel = (loc) => String(loc),
  getIcon,
}: UseTabHistoryOptions<T>): UseTabHistoryResult<T> {
  const [state, setState] = useState<GenericHistoryState<T>>(() => {
    const resolved =
      typeof initialLocation === 'function'
        ? (initialLocation as () => T)()
        : initialLocation;
    return createGenericHistory(resolved);
  });

  const currentLocation = state.history[state.index] ?? state.history[0];

  const pushLocation = useCallback(
    (next: T) => {
      setState((prev) => pushGenericHistory(prev, next, isEqual, maxEntries));
    },
    [isEqual, maxEntries]
  );

  const onGoBack = useCallback(() => {
    setState((prev) => goBackGenericHistory(prev));
  }, []);

  const onGoForward = useCallback(() => {
    setState((prev) => goForwardGenericHistory(prev));
  }, []);

  const onJumpToHistoryIndex = useCallback((index: number) => {
    setState((prev) => jumpGenericHistoryIndex(prev, index));
  }, []);

  const canGoBack = canGoBackHistory(state);
  const canGoForward = canGoForwardHistory(state);

  const backEntries = useMemo<TopNavigationHistoryEntry[]>(
    () =>
      getBackGenericEntries(state).map((item) => ({
        index: item.index,
        label: formatLabel(item.location),
        icon: getIcon ? getIcon(item.location) : undefined,
      })),
    [formatLabel, getIcon, state]
  );

  const forwardEntries = useMemo<TopNavigationHistoryEntry[]>(
    () =>
      getForwardGenericEntries(state).map((item) => ({
        index: item.index,
        label: formatLabel(item.location),
        icon: getIcon ? getIcon(item.location) : undefined,
      })),
    [formatLabel, getIcon, state]
  );

  const topNavProps = useMemo(
    () => ({
      canGoBack,
      canGoForward,
      onGoBack,
      onGoForward,
      onJumpToHistoryIndex,
      backEntries,
      forwardEntries,
    }),
    [backEntries, canGoBack, canGoForward, forwardEntries, onGoBack, onGoForward, onJumpToHistoryIndex]
  );

  return {
    state,
    currentLocation,
    pushLocation,
    canGoBack,
    canGoForward,
    onGoBack,
    onGoForward,
    onJumpToHistoryIndex,
    backEntries,
    forwardEntries,
    topNavProps,
  };
}
