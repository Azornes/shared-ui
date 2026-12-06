import test from 'node:test';
import assert from 'node:assert/strict';
import {
  deepMergeTranslations,
  buildMergedLocaleResources,
  createSharedI18n,
} from './merge.ts';
import {
  SUPPORTED_LOCALES,
  normalizeLocale,
} from './locales.ts';
import {
  resolveBcp47,
  formatAge,
  pluralizePolish,
  formatRelativeTime,
  parseFlexibleDate,
} from './formatters.ts';
import enShared from '../locales/en.json' with { type: 'json' };
import plShared from '../locales/pl.json' with { type: 'json' };
import deShared from '../locales/de.json' with { type: 'json' };
import arShared from '../locales/ar.json' with { type: 'json' };

test('deepMergeTranslations merges nested objects and lets app keys override', () => {
  const merged = deepMergeTranslations(
    { common: { save: 'Save', cancel: 'Cancel' }, modal: { close: 'Close' } },
    { common: { save: 'Save App' }, domain: { title: 'My App' } }
  );

  assert.deepEqual(merged, {
    common: { save: 'Save App', cancel: 'Cancel' },
    modal: { close: 'Close' },
    domain: { title: 'My App' },
  });
});

test('buildMergedLocaleResources and createSharedI18n merge shared and app locales', async () => {
  const shared = { en: enShared, pl: plShared, de: deShared, ar: arShared };
  const resources = buildMergedLocaleResources(shared, {
    en: { domain: { hello: 'Hello' } },
    pl: { domain: { hello: 'Cześć' } },
  });

  assert.equal((resources.en.translation.domain as Record<string, string>).hello, 'Hello');
  assert.equal((resources.pl.translation.common as Record<string, string>).save, 'Zapisz');

  const instance = createSharedI18n({
    sharedDictionaries: shared,
    appDictionaries: {
      en: { domain: { hello: 'Hello' } },
      pl: { domain: { hello: 'Cześć' } },
    },
  });

  await instance.changeLanguage('pl');
  assert.equal(instance.t('common.save'), 'Zapisz');
  assert.equal(instance.t('domain.hello'), 'Cześć');
  await instance.changeLanguage('en');
});

test('locale metadata and formatting helpers work across supported languages', () => {
  assert.equal(SUPPORTED_LOCALES.ar.dir, 'rtl');
  assert.equal(resolveBcp47('pl'), 'pl-PL');
  assert.equal(normalizeLocale('pl-PL'), 'pl');
  assert.equal(formatAge(3720, 'en'), '1h 2m');
  assert.equal(pluralizePolish(2, 'okno', 'okna', 'okien'), 'okna');
  assert.equal(pluralizePolish(5, 'okno', 'okna', 'okien'), 'okien');

  const dmy = parseFlexibleDate('24.03.2024 14:30:00');
  assert.equal(dmy.getFullYear(), 2024);

  const base = new Date('2026-05-15T12:00:00Z');
  const fiveMinAgo = new Date(base.getTime() - 5 * 60 * 1000);
  assert.equal(formatRelativeTime(fiveMinAgo, 'pl', base), '5 minut temu');
});
