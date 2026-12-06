import type { LocaleMetadata, SupportedLocale } from './types.ts';

export const SUPPORTED_LOCALES: Record<SupportedLocale, LocaleMetadata> = {
  en: {
    code: 'en',
    bcp47: 'en-US',
    name: 'English',
    nativeName: 'English',
    dir: 'ltr',
    flag: '🇺🇸',
  },
  pl: {
    code: 'pl',
    bcp47: 'pl-PL',
    name: 'Polish',
    nativeName: 'Polski',
    dir: 'ltr',
    flag: '🇵🇱',
  },
  de: {
    code: 'de',
    bcp47: 'de-DE',
    name: 'German',
    nativeName: 'Deutsch',
    dir: 'ltr',
    flag: '🇩🇪',
  },
  ar: {
    code: 'ar',
    bcp47: 'ar-SA',
    name: 'Arabic',
    nativeName: 'العربية',
    dir: 'rtl',
    flag: '🇸🇦',
  },
};

export const DEFAULT_LOCALE: SupportedLocale = 'pl';

export function isSupportedLocale(locale: string): locale is SupportedLocale {
  return locale in SUPPORTED_LOCALES;
}

export function normalizeLocale(locale: string | undefined | null): SupportedLocale {
  if (!locale) return DEFAULT_LOCALE;
  const clean = locale.toLowerCase().split('-')[0].split('_')[0].trim();
  if (isSupportedLocale(clean)) {
    return clean;
  }
  return DEFAULT_LOCALE;
}

export function getLocaleMetadata(locale: string): LocaleMetadata {
  return SUPPORTED_LOCALES[normalizeLocale(locale)];
}
