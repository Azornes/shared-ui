export interface GenericHistoryState<TLoc> {
  history: TLoc[];
  index: number;
}

export interface GenericHistoryItem<TLoc> {
  index: number;
  location: TLoc;
}

export const MAX_HISTORY_ENTRIES = 50;
export const LONG_PRESS_MS = 400;

export function createGenericHistory<TLoc>(initialLocation: TLoc): GenericHistoryState<TLoc> {
  return {
    history: [initialLocation],
    index: 0,
  };
}

export function pushGenericHistory<TLoc>(
  state: GenericHistoryState<TLoc>,
  nextLoc: TLoc,
  areEqual: (a: TLoc, b: TLoc) => boolean,
  maxEntries: number = MAX_HISTORY_ENTRIES
): GenericHistoryState<TLoc> {
  const currentLoc = state.history[state.index];
  if (currentLoc !== undefined && areEqual(currentLoc, nextLoc)) {
    return state;
  }

  const truncated = state.history.slice(0, state.index + 1);
  const updated = [...truncated, nextLoc];

  if (updated.length > maxEntries) {
    updated.shift();
  }

  return {
    history: updated,
    index: updated.length - 1,
  };
}

export function canGoBackHistory<TLoc>(state: GenericHistoryState<TLoc>): boolean {
  return state.index > 0 && state.history.length > 1;
}

export function canGoForwardHistory<TLoc>(state: GenericHistoryState<TLoc>): boolean {
  return state.index >= 0 && state.index < state.history.length - 1;
}

export function goBackGenericHistory<TLoc>(
  state: GenericHistoryState<TLoc>
): GenericHistoryState<TLoc> {
  if (!canGoBackHistory(state)) return state;
  return {
    ...state,
    index: state.index - 1,
  };
}

export function goForwardGenericHistory<TLoc>(
  state: GenericHistoryState<TLoc>
): GenericHistoryState<TLoc> {
  if (!canGoForwardHistory(state)) return state;
  return {
    ...state,
    index: state.index + 1,
  };
}

export function jumpGenericHistoryIndex<TLoc>(
  state: GenericHistoryState<TLoc>,
  targetIndex: number
): GenericHistoryState<TLoc> {
  if (targetIndex < 0 || targetIndex >= state.history.length || targetIndex === state.index) {
    return state;
  }
  return {
    ...state,
    index: targetIndex,
  };
}

export function getBackGenericEntries<TLoc>(
  state: GenericHistoryState<TLoc>
): GenericHistoryItem<TLoc>[] {
  if (state.index <= 0) return [];
  return state.history
    .slice(0, state.index)
    .map((location, idx) => ({ index: idx, location }))
    .reverse();
}

export function getForwardGenericEntries<TLoc>(
  state: GenericHistoryState<TLoc>
): GenericHistoryItem<TLoc>[] {
  if (state.index >= state.history.length - 1) return [];
  const base = state.index + 1;
  return state.history
    .slice(base)
    .map((location, idx) => ({ index: base + idx, location }));
}

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== 'object') return false;
  if (typeof HTMLElement !== 'undefined' && !(target instanceof HTMLElement)) {
    return false;
  }
  const el = target as { isContentEditable?: boolean; tagName?: string };
  const tag = typeof el.tagName === 'string' ? el.tagName.toUpperCase() : '';
  return (
    Boolean(el.isContentEditable) ||
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT'
  );
}
