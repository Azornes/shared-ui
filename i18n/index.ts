import i18n from 'i18next';
import enSharedTranslations from '../locales/en.json' with { type: 'json' };
import plSharedTranslations from '../locales/pl.json' with { type: 'json' };
import deSharedTranslations from '../locales/de.json' with { type: 'json' };
import arSharedTranslations from '../locales/ar.json' with { type: 'json' };
import type { SupportedLocale, TextDirection, TranslationDictionary } from './types.ts';
import { getLocaleMetadata, normalizeLocale } from './locales.ts';
import { applyHtmlAttributes } from './merge.ts';

export const sharedLocales: Record<SupportedLocale, TranslationDictionary> = {
  en: enSharedTranslations as TranslationDictionary,
  pl: plSharedTranslations as TranslationDictionary,
  de: deSharedTranslations as TranslationDictionary,
  ar: arSharedTranslations as TranslationDictionary,
};

export async function changeLanguage(locale: string): Promise<void> {
  const norm = normalizeLocale(locale);
  await i18n.changeLanguage(norm);
  applyHtmlAttributes(norm);
}

export function getCurrentLocale(): SupportedLocale {
  return normalizeLocale(i18n.language);
}

export function getCurrentDirection(): TextDirection {
  return getLocaleMetadata(getCurrentLocale()).dir;
}

export { useTranslation, Trans } from 'react-i18next';
export type * from './types.ts';
export * from './locales.ts';
export * from './formatters.ts';
export * from './merge.ts';
export { i18n };
