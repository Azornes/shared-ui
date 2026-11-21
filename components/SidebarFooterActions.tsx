import React, { useRef } from 'react';
import { Moon, ScrollText, Settings, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  changeLanguage,
  getLocaleMetadata,
  normalizeLocale,
  type SupportedLocale,
} from '../i18n/index.ts';
import type { UiSettings } from '../types/index.ts';
import { getLocaleFlagIcon } from '../utils/flagHelpers.tsx';
import {
  createPointerClickGuard,
  isPrimaryPointerActivation,
} from '../utils/pointerActivation.ts';

export interface SidebarFooterActionsProps {
  /** Current effective theme ('dark' | 'light') */
  theme: 'dark' | 'light';
  /** Whether the sidebar is currently collapsed */
  isEffectiveCollapsed?: boolean;
  /** Optional UI settings object to automatically read sidebar_show_* flags */
  ui?: Partial<UiSettings>;
  /** Explicit override for showing the language switcher button (defaults to ui?.sidebar_show_language !== false) */
  showLanguage?: boolean;
  /** Explicit override for showing the light/dark theme toggle button (defaults to ui?.sidebar_show_theme_toggle !== false) */
  showThemeToggle?: boolean;
  /** Explicit override for showing the log viewer button (defaults to ui?.sidebar_show_logs !== false) */
  showLogs?: boolean;
  /** Custom handler for cycling the UI language; if omitted, cycles through ['en', 'pl', 'de', 'ar'] */
  onCycleLanguage?: () => void | Promise<void>;
  /** Handler for toggling between light and dark theme */
  onToggleTheme?: () => void;
  /** Handler for opening the event log viewer modal */
  onOpenLogs?: () => void;
  /** Number of error entries to display as a badge on the Logs button */
  errorCount?: number;
  /** Handler for opening the Settings view */
  onOpenSettings?: () => void;
  /** Optional prefetch callback invoked on hover/focus of the Settings button */
  onPrefetchSettings?: () => void;
  /** Activate Settings button immediately on primary mouse/pen pointerdown (default: true) */
  activateSettingsOnPointerDown?: boolean;
  /** Whether the Settings tab is currently active */
  isSettingsActive?: boolean;
  /** Optional extra items rendered above the standard footer buttons */
  extraTopSlot?: React.ReactNode;
  /** Optional extra items rendered below the Settings button */
  extraBottomSlot?: React.ReactNode;
}

const DEFAULT_LOCALE_CYCLE: SupportedLocale[] = ['en', 'pl', 'de', 'ar'];

export const SidebarFooterActions: React.FC<SidebarFooterActionsProps> = ({
  theme,
  isEffectiveCollapsed = false,
  ui,
  showLanguage,
  showThemeToggle,
  showLogs,
  onCycleLanguage,
  onToggleTheme,
  onOpenLogs,
  errorCount = 0,
  onOpenSettings,
  onPrefetchSettings,
  activateSettingsOnPointerDown = true,
  isSettingsActive = false,
  extraTopSlot,
  extraBottomSlot,
}) => {
  const { t, i18n } = useTranslation();
  const settingsPointerGuardRef = useRef(createPointerClickGuard());
  const currentLang = normalizeLocale(i18n.language);
  const currentMeta = getLocaleMetadata(currentLang);

  const isLanguageVisible = showLanguage ?? ui?.sidebar_show_language !== false;
  const isThemeToggleVisible = showThemeToggle ?? ui?.sidebar_show_theme_toggle !== false;
  const isLogsVisible = showLogs ?? ui?.sidebar_show_logs !== false;

  const handleLanguageClick = () => {
    if (onCycleLanguage) {
      void onCycleLanguage();
      return;
    }
    const curIdx = DEFAULT_LOCALE_CYCLE.indexOf(currentLang);
    const nextIdx = (curIdx >= 0 ? curIdx + 1 : 0) % DEFAULT_LOCALE_CYCLE.length;
    void changeLanguage(DEFAULT_LOCALE_CYCLE[nextIdx]);
  };

  return (
    <>
      {extraTopSlot}

      {isLanguageVisible && (
        <button
          type="button"
          className="sidebar-nav-item lang-item"
          onClick={handleLanguageClick}
          title={`${currentMeta.nativeName} (${currentMeta.name}) - ${t('nav.switchLanguage', {
            defaultValue: 'Switch language',
          })}`}
          aria-label={t('nav.switchLanguage', { defaultValue: 'Switch language' })}
        >
          <span className="nav-item-icon nav-item-flag">
            {getLocaleFlagIcon(currentMeta.code, 18, 'circle')}
          </span>
          <div className="nav-item-label flex items-center justify-between flex-1 pr-2 min-w-0">
            <span className="lang-name-text truncate">{currentMeta.nativeName}</span>
            <span className="lang-code-badge shrink-0">{currentMeta.code.toUpperCase()}</span>
          </div>
        </button>
      )}

      {isThemeToggleVisible && onToggleTheme && (
        <button
          type="button"
          className="sidebar-nav-item"
          onClick={onToggleTheme}
          title={
            isEffectiveCollapsed
              ? t('nav.switchTheme', {
                  mode: theme === 'dark' ? t('nav.lightMode') : t('nav.darkMode'),
                  defaultValue: theme === 'dark' ? 'Light mode' : 'Dark mode',
                })
              : undefined
          }
        >
          <span className="nav-item-icon">
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </span>
          <span className="nav-item-label">
            {theme === 'dark'
              ? t('nav.lightMode', { defaultValue: 'Tryb jasny' })
              : t('nav.darkMode', { defaultValue: 'Tryb ciemny' })}
          </span>
        </button>
      )}

      {isLogsVisible && onOpenLogs && (
        <button
          type="button"
          className="sidebar-nav-item"
          onClick={onOpenLogs}
          title={
            isEffectiveCollapsed
              ? `${t('nav.logs', { defaultValue: 'Dziennik' })} (Ctrl+Shift+L)${
                  errorCount > 0 ? ` (${errorCount})` : ''
                }`
              : undefined
          }
        >
          <span className="nav-item-icon">
            <span className="relative inline-flex items-center justify-center w-5 h-5">
              <ScrollText size={18} />
              {errorCount > 0 && isEffectiveCollapsed && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-[var(--panel)] animate-pulse" />
              )}
            </span>
          </span>
          <div className="nav-item-label flex items-center justify-between flex-1 pr-2 min-w-0">
            <span className="truncate">{t('nav.logs', { defaultValue: 'Dziennik' })}</span>
            {errorCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-red-500/20 text-red-400 border border-red-500/30 shrink-0">
                {errorCount}
              </span>
            )}
          </div>
        </button>
      )}

      {onOpenSettings && (
        <button
          type="button"
          className={`sidebar-nav-item ${isSettingsActive ? 'active' : ''}`}
          onMouseEnter={onPrefetchSettings}
          onFocus={onPrefetchSettings}
          onPointerDown={(e) => {
            if (!activateSettingsOnPointerDown || !isPrimaryPointerActivation(e)) {
              return;
            }
            settingsPointerGuardRef.current.markActivated('settings');
            onOpenSettings();
          }}
          onClick={(e) => {
            if (
              activateSettingsOnPointerDown &&
              settingsPointerGuardRef.current.shouldIgnoreClick('settings', e.detail)
            ) {
              return;
            }
            onOpenSettings();
          }}
          title={isEffectiveCollapsed ? t('nav.settings', { defaultValue: 'Ustawienia' }) : undefined}
        >
          <span className="nav-item-icon">
            <Settings size={18} />
          </span>
          <span className="nav-item-label">{t('nav.settings', { defaultValue: 'Ustawienia' })}</span>
        </button>
      )}

      {extraBottomSlot}
    </>
  );
};
