import i18n, { type i18n as I18nInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import type { SupportedLocale, TranslationDictionary } from './types.ts';
import { DEFAULT_LOCALE, getLocaleMetadata, normalizeLocale } from './locales.ts';

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Deeply merges base shared translations with application-specific overrides/additions.
 * App-specific keys take precedence over shared keys when paths collide.
 */
export function deepMergeTranslations(
  base: TranslationDictionary,
  override?: TranslationDictionary | null
): TranslationDictionary {
  if (!override) return { ...base };
  const result: TranslationDictionary = { ...base };
  for (const [key, val] of Object.entries(override)) {
    const existing = result[key];
    if (isPlainRecord(existing) && isPlainRecord(val)) {
      result[key] = deepMergeTranslations(
        existing as TranslationDictionary,
        val as TranslationDictionary
      );
    } else if (val !== undefined) {
      result[key] = val as string | TranslationDictionary;
    }
  }
  return result;
}

export type LocaleDictionaries = Partial<Record<SupportedLocale, TranslationDictionary>>;

export function buildMergedLocaleResources(
  sharedDictionaries: Record<SupportedLocale, TranslationDictionary>,
  appDictionaries: LocaleDictionaries
): Record<SupportedLocale, { translation: TranslationDictionary }> {
  const locales: SupportedLocale[] = ['en', 'pl', 'de', 'ar'];
  const resources = {} as Record<SupportedLocale, { translation: TranslationDictionary }>;
  for (const loc of locales) {
    resources[loc] = {
      translation: deepMergeTranslations(
        sharedDictionaries[loc] || {},
        appDictionaries[loc] || {}
      ),
    };
  }
  return resources;
}

export function applyHtmlAttributes(locale: string): void {
  const meta = getLocaleMetadata(locale);
  if (typeof document !== 'undefined') {
    document.documentElement.lang = meta.bcp47;
    document.documentElement.dir = meta.dir;
    document.documentElement.setAttribute('data-locale', meta.code);
  }
}

export interface DetectLocaleOptions {
  localeStorageKeys?: string[];
  settingsStorageKeys?: string[];
  fallbackLocale?: SupportedLocale;
}

export function detectInitialLocale(options: DetectLocaleOptions = {}): SupportedLocale {
  const {
    localeStorageKeys = ['app_locale'],
    settingsStorageKeys = ['app_settings'],
    fallbackLocale = DEFAULT_LOCALE,
  } = options;

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      for (const key of localeStorageKeys) {
        const stored = window.localStorage.getItem(key);
        if (stored) {
          return normalizeLocale(stored);
        }
      }

      for (const key of settingsStorageKeys) {
        const raw = window.localStorage.getItem(key);
        if (raw) {
          const parsed = JSON.parse(raw) as { ui?: { language?: string } };
          if (parsed?.ui?.language) {
            return normalizeLocale(parsed.ui.language);
          }
        }
      }
    } catch {
      // ignore localStorage read/parse errors
    }

    if (typeof navigator !== 'undefined' && navigator.language) {
      return normalizeLocale(navigator.language);
    }
  }

  return fallbackLocale;
}

export interface CreateSharedI18nOptions extends DetectLocaleOptions {
  sharedDictionaries: Record<SupportedLocale, TranslationDictionary>;
  appDictionaries?: LocaleDictionaries;
  persistLocaleKey?: string;
  fallbackLng?: SupportedLocale;
}

/**
 * Initializes i18next by merging shared UI locales with app-specific locales.
 */
export function createSharedI18n(options: CreateSharedI18nOptions): I18nInstance {
  const {
    sharedDictionaries,
    appDictionaries = {},
    persistLocaleKey = 'app_locale',
    fallbackLng = 'en',
  } = options;

  const resources = buildMergedLocaleResources(sharedDictionaries, appDictionaries);
  const initialLocale = detectInitialLocale(options);

  if (!i18n.isInitialized) {
    void i18n.use(initReactI18next).init({
      resources,
      lng: initialLocale,
      fallbackLng,
      interpolation: {
        escapeValue: false,
      },
      react: {
        useSuspense: false,
      },
    });
  } else {
    for (const [lng, bundle] of Object.entries(resources)) {
      i18n.addResourceBundle(lng, 'translation', bundle.translation, true, true);
    }
  }

  applyHtmlAttributes(initialLocale);

  i18n.on('languageChanged', (lng: string) => {
    const norm = normalizeLocale(lng);
    applyHtmlAttributes(norm);
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(persistLocaleKey, norm);
      } catch {
        // ignore
      }
    }
  });

  return i18n;
}
