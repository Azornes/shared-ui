import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_HISTORY_ENTRIES,
  createGenericHistory,
  pushGenericHistory,
  canGoBackHistory,
  canGoForwardHistory,
  goBackGenericHistory,
  goForwardGenericHistory,
  jumpGenericHistoryIndex,
  getBackGenericEntries,
  getForwardGenericEntries,
} from './tabHistory.ts';

interface Loc {
  tab: string;
  sub?: string;
}

const eqLoc = (a: Loc, b: Loc) => a.tab === b.tab && a.sub === b.sub;

test('generic history handles push, deduplication, back, forward, jump, and cap', () => {
  let state = createGenericHistory<Loc>({ tab: 'home' });
  assert.equal(canGoBackHistory(state), false);
  assert.equal(canGoForwardHistory(state), false);

  state = pushGenericHistory(state, { tab: 'home' }, eqLoc);
  assert.equal(state.history.length, 1);

  state = pushGenericHistory(state, { tab: 'settings', sub: 'appearance' }, eqLoc);
  state = pushGenericHistory(state, { tab: 'settings', sub: 'general' }, eqLoc);
  assert.equal(state.index, 2);
  assert.equal(canGoBackHistory(state), true);

  const backEntries = getBackGenericEntries(state);
  assert.deepEqual(
    backEntries.map((e) => e.index),
    [1, 0]
  );

  state = goBackGenericHistory(state);
  assert.equal(state.index, 1);
  assert.equal(canGoForwardHistory(state), true);
  assert.deepEqual(
    getForwardGenericEntries(state).map((e) => e.index),
    [2]
  );

  state = pushGenericHistory(state, { tab: 'logs' }, eqLoc);
  assert.equal(canGoForwardHistory(state), false);
  assert.equal(state.history.length, 3);

  state = jumpGenericHistoryIndex(state, 0);
  assert.equal(state.index, 0);

  state = goForwardGenericHistory(state);
  assert.equal(state.index, 1);

  for (let i = 0; i < MAX_HISTORY_ENTRIES + 5; i++) {
    state = pushGenericHistory(state, { tab: `t-${i}` }, eqLoc);
  }
  assert.equal(state.history.length, MAX_HISTORY_ENTRIES);
});
