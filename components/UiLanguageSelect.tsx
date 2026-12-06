import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  SUPPORTED_LOCALES,
  changeLanguage,
  normalizeLocale,
  type LocaleMetadata,
  type SupportedLocale,
} from '../i18n/index.ts';
import { getLocaleFlagIcon } from '../utils/flagHelpers.tsx';
import { SearchableSelect, type SearchableSelectOption } from './SearchableSelect.tsx';
import { SettingRow, SettingSection } from './SettingsLayout.tsx';

export interface UiLanguageSelectProps {
  /** Active language code; defaults to current i18n language if omitted */
  value?: string;
  /** Change callback; defaults to shared-ui changeLanguage(code) if omitted */
  onChange?: (locale: SupportedLocale) => void | Promise<void>;
  /** Optional custom subset or metadata list; defaults to Object.values(SUPPORTED_LOCALES) */
  locales?: LocaleMetadata[];
  id?: string;
  disabled?: boolean;
  className?: string;
  buttonClassName?: string;
  menuClassName?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  flagVariant?: 'circle' | 'squircle' | 'rectangle';
  flagSize?: number;
  hideBadge?: boolean;
}

export const UiLanguageSelect: React.FC<UiLanguageSelectProps> = ({
  value,
  onChange,
  locales,
  id = 'app-ui-language',
  disabled = false,
  className,
  buttonClassName,
  menuClassName,
  placeholder,
  searchPlaceholder,
  flagVariant = 'circle',
  flagSize = 16,
  hideBadge = false,
}) => {
  const { t, i18n } = useTranslation();
  const selectedLang = normalizeLocale(value ?? i18n.language);

  const localeList = useMemo(
    () => (locales && locales.length > 0 ? locales : Object.values(SUPPORTED_LOCALES)),
    [locales]
  );

  const options = useMemo<SearchableSelectOption[]>(
    () =>
      localeList.map((loc) => ({
        value: loc.code,
        label: `${loc.nativeName} (${loc.name})`,
        ...(hideBadge
          ? {}
          : {
              badge: loc.code.toUpperCase(),
              badgeType: 'default' as const,
            }),
        icon: getLocaleFlagIcon(loc.code, flagSize, flagVariant),
        keywords: [loc.code, loc.name, loc.nativeName, loc.bcp47],
      })),
    [localeList, flagSize, flagVariant, hideBadge]
  );

  const handleSelect = (code: string) => {
    const normalized = normalizeLocale(code);
    if (onChange) {
      void onChange(normalized);
    } else {
      void changeLanguage(normalized);
    }
  };

  return (
    <SearchableSelect
      id={id}
      value={selectedLang}
      onChange={handleSelect}
      options={options}
      disabled={disabled}
      className={className}
      buttonClassName={buttonClassName}
      menuClassName={menuClassName}
      placeholder={
        placeholder ?? t('languageSelect.placeholder', { defaultValue: 'Wybierz język...' })
      }
      searchPlaceholder={
        searchPlaceholder ??
        t('languageSelect.searchPlaceholder', {
          defaultValue: 'Szukaj (Polski, English, Deutsch, العربية)...',
        })
      }
    />
  );
};

export interface LanguageSettingsSectionProps {
  /** Active language code; defaults to current i18n language if omitted */
  value?: string;
  /** Change callback; defaults to shared-ui changeLanguage(code) if omitted */
  onChange?: (locale: SupportedLocale) => void | Promise<void>;
  title?: string;
  languageLabel?: string;
  languageDescription?: React.ReactNode;
  languageTooltip?: string;
  showDirectionRow?: boolean;
  directionLabel?: string;
  directionDescription?: React.ReactNode;
  selectId?: string;
  locales?: LocaleMetadata[];
  disabled?: boolean;
  extraRows?: React.ReactNode;
}

export const LanguageSettingsSection: React.FC<LanguageSettingsSectionProps> = ({
  value,
  onChange,
  title,
  languageLabel,
  languageDescription,
  languageTooltip,
  showDirectionRow = true,
  directionLabel,
  directionDescription,
  selectId = 'app-ui-language',
  locales,
  disabled = false,
  extraRows,
}) => {
  const { t, i18n } = useTranslation();
  const selectedLang = normalizeLocale(value ?? i18n.language);
  const activeLocaleMeta = SUPPORTED_LOCALES[selectedLang];

  return (
    <SettingSection
      title={
        title ?? t('languageSelect.sectionTitle', { defaultValue: 'Język i Formatowanie' })
      }
    >
      <SettingRow
        label={
          languageLabel ?? t('settings.languageTitle', { defaultValue: 'Język aplikacji' })
        }
        description={
          languageDescription ??
          t('settings.languageDesc', {
            defaultValue: 'Wybierz język wyświetlania całego interfejsu aplikacji',
          })
        }
        tooltipText={
          languageTooltip ??
          t('settings.languageDesc', {
            defaultValue: 'Wybierz język wyświetlania całego interfejsu aplikacji',
          })
        }
        control={
          <UiLanguageSelect
            id={selectId}
            value={selectedLang}
            onChange={onChange}
            locales={locales}
            disabled={disabled}
          />
        }
      />

      {showDirectionRow && (
        <SettingRow
          label={
            directionLabel ??
            t('settings.layoutDirection', { defaultValue: 'Kierunek układu interfejsu' })
          }
          description={
            directionDescription ??
            t('languageSelect.directionDesc', {
              defaultValue: 'Kierunek zapisu tekstu dla aktywnego języka',
            })
          }
          control={
            <div className="flex items-center gap-2">
              <span className="pill calm text-xs px-2.5 py-1 rounded-full bg-[var(--control-bg)] border border-[var(--border)] font-medium">
                {activeLocaleMeta?.dir === 'rtl'
                  ? t('settings.directionRtl', { defaultValue: 'Od prawej do lewej (RTL)' })
                  : t('settings.directionLtr', { defaultValue: 'Od lewej do prawej (LTR)' })}
              </span>
              <span className="text-xs text-[var(--fg-dim)] font-mono">
                {activeLocaleMeta?.bcp47}
              </span>
            </div>
          }
        />
      )}

      {extraRows}
    </SettingSection>
  );
};
