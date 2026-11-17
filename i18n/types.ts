export type SupportedLocale = 'en' | 'pl' | 'de' | 'ar';

export type TextDirection = 'ltr' | 'rtl';

export interface LocaleMetadata {
  code: SupportedLocale;
  bcp47: string;
  name: string;
  nativeName: string;
  dir: TextDirection;
  flag: string;
}

export type TranslationDictionary = {
  [key: string]: string | TranslationDictionary;
};
