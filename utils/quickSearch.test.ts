import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeSearchText,
  rankQuickSearchItems,
  type QuickSearchItem,
} from './quickSearch.ts';

const SAMPLE_ITEMS: readonly QuickSearchItem<'general' | 'appearance' | 'hotkeys' | 'logs'>[] = [
  {
    id: 'general-lang',
    targetId: 'general',
    title: 'Interface Language',
    description: 'Choose the display language and RTL direction',
    keywords: ['locale', 'język', 'sprache', 'polski'],
  },
  {
    id: 'appearance-theme',
    targetId: 'appearance',
    title: 'Theme & Colors',
    description: 'Configure dark mode, accent palette and fonts',
    keywords: ['dark', 'light', 'motyw', 'wygląd', 'czcionka'],
  },
  {
    id: 'hotkeys-global',
    targetId: 'hotkeys',
    title: 'Keyboard Shortcuts',
    description: 'Assign global hotkey bindings',
    keywords: ['skróty', 'klawiszowe', 'tastenkürzel', 'keybind'],
  },
  {
    id: 'logs-diag',
    targetId: 'logs',
    title: 'Diagnostics',
    description: 'Inspect logs and copy diagnostic reports',
    keywords: ['debug', 'raport', 'errors'],
  },
];

test('normalizeSearchText strips accents, folds Polish ł/Ł, collapses whitespace, and lowercases', () => {
  assert.equal(normalizeSearchText('  Skróty  '), 'skroty');
  assert.equal(normalizeSearchText('  Tłumaczenie   Słownik ŁÓDŹ '), 'tlumaczenie slownik lodz');
  assert.equal(normalizeSearchText('Übersetzung Straße'), 'ubersetzung straße');
  assert.equal(normalizeSearchText('   '), '');
});

test('rankQuickSearchItems returns empty array for blank query', () => {
  assert.deepEqual(rankQuickSearchItems('   ', SAMPLE_ITEMS), []);
});

test('rankQuickSearchItems ranks exact/title matches highest and matches diacritic-free keywords', () => {
  const exactTitle = rankQuickSearchItems('diagnostics', SAMPLE_ITEMS);
  assert.equal(exactTitle[0]?.item.id, 'logs-diag');
  assert.equal(exactTitle[0]?.score, 100);

  const diacriticFree = rankQuickSearchItems('skroty', SAMPLE_ITEMS);
  assert.equal(diacriticFree[0]?.item.id, 'hotkeys-global');
  assert.equal(diacriticFree[0]?.item.targetId, 'hotkeys');

  const polishStrokeFree = rankQuickSearchItems('wyglad', SAMPLE_ITEMS);
  assert.equal(polishStrokeFree[0]?.item.id, 'appearance-theme');
  assert.equal(polishStrokeFree[0]?.item.targetId, 'appearance');

  const multiToken = rankQuickSearchItems('dark font', SAMPLE_ITEMS);
  assert.equal(multiToken.length, 1);
  assert.equal(multiToken[0]?.item.id, 'appearance-theme');

  const unmatched = rankQuickSearchItems('nonexistentxyz', SAMPLE_ITEMS);
  assert.deepEqual(unmatched, []);
});
