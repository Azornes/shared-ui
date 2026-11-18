// ============================================================================
// shared-ui public barrel exports
// ============================================================================

// Layout & Shell Components
export { AppShell } from './components/AppShell.tsx';
export type { AppShellProps, SidebarNavItem } from './components/AppShell.tsx';

export { SidebarFooterActions } from './components/SidebarFooterActions.tsx';
export type { SidebarFooterActionsProps } from './components/SidebarFooterActions.tsx';

export { TopNavigation } from './components/TopNavigation.tsx';
export type {
  TopNavigationProps,
  TopNavigationBreadcrumb,
  TopNavigationHistoryEntry,
} from './components/TopNavigation.tsx';

export { SettingsLayout, SettingRow, SettingSection } from './components/SettingsLayout.tsx';
export type {
  SettingsLayoutProps,
  SettingsNavGroup,
  SettingsNavItem,
  SettingRowProps,
  SettingSectionProps,
} from './components/SettingsLayout.tsx';

// Core Reusable UI Components
export { AppErrorBoundary } from './components/AppErrorBoundary.tsx';
export type { AppErrorBoundaryProps } from './components/AppErrorBoundary.tsx';

export { AppearanceSettingsSection } from './components/AppearanceSettingsSection.tsx';
export type { AppearanceSettingsSectionProps } from './components/AppearanceSettingsSection.tsx';

export { CollapsibleCard } from './components/CollapsibleCard.tsx';
export type { CollapsibleCardProps } from './components/CollapsibleCard.tsx';

export { ColorPresetDropdown } from './components/ColorPresetDropdown.tsx';
export type {
  ColorPresetDropdownProps,
  ColorPresetOption,
} from './components/ColorPresetDropdown.tsx';

export { CopyButton } from './components/CopyButton.tsx';
export type { CopyButtonProps } from './components/CopyButton.tsx';

export { DiagnosticsSettingsSection } from './components/DiagnosticsSettingsSection.tsx';
export type { DiagnosticsSettingsSectionProps } from './components/DiagnosticsSettingsSection.tsx';

export { DropzoneCard } from './components/DropzoneCard.tsx';
export type { DropzoneCardProps, DropzoneStatusMessage } from './components/DropzoneCard.tsx';

export {
  PlFlagIcon,
  GbFlagIcon,
  UsFlagIcon,
  ZhFlagIcon,
  JaFlagIcon,
  KoFlagIcon,
  DeFlagIcon,
  FrFlagIcon,
  EsFlagIcon,
  ItFlagIcon,
  RuFlagIcon,
  UkFlagIcon,
  PtFlagIcon,
  CsFlagIcon,
  NlFlagIcon,
  TrFlagIcon,
  SvFlagIcon,
  ArFlagIcon,
  HiFlagIcon,
  AutoFlagIcon,
  LocaleFlagIcon,
} from './components/FlagIcons.tsx';
export { getLocaleFlagIcon } from './utils/flagHelpers.tsx';
export type { FlagIconProps } from './components/FlagIcons.tsx';

export { FontPickerDropdown, FontStylePickerDropdown } from './components/FontPickerDropdown.tsx';
export type {
  FontOption,
  FontPickerDropdownProps,
  FontStyleOption,
  FontStylePickerDropdownProps,
} from './components/FontPickerDropdown.tsx';

export { GlobalTooltip, Tooltip } from './components/GlobalTooltip.tsx';

export { HelpTip } from './components/HelpTip.tsx';
export type { HelpTipProps } from './components/HelpTip.tsx';

export { HotkeyRecorder } from './components/HotkeyRecorder.tsx';
export type { HotkeyRecorderProps } from './components/HotkeyRecorder.tsx';

export { LogViewerModal } from './components/LogViewerModal.tsx';
export type { LogViewerModalProps } from './components/LogViewerModal.tsx';

export { Modal } from './components/Modal.tsx';
export type { ModalProps } from './components/Modal.tsx';

export { PathInput } from './components/PathInput.tsx';
export type { PathInputProps } from './components/PathInput.tsx';

export { PixelNumberInput } from './components/PixelNumberInput.tsx';
export type { PixelNumberInputProps } from './components/PixelNumberInput.tsx';

export { ProgressBar } from './components/ProgressBar.tsx';
export type { ProgressBarProps } from './components/ProgressBar.tsx';

export { QuickJumpModal } from './components/QuickJumpModal.tsx';
export type { QuickJumpModalProps, QuickJumpItem } from './components/QuickJumpModal.tsx';

export { SearchableSelect } from './components/SearchableSelect.tsx';
export type {
  SearchableSelectProps,
  SearchableSelectOption,
  SearchableSelectGroup,
  SearchableSelectBadge,
  SearchableSelectBadgeType,
  SearchableSelectInfoCardContext,
} from './components/SearchableSelect.tsx';

export { ThemePickerDropdown } from './components/ThemePickerDropdown.tsx';
export type { ThemePickerDropdownProps } from './components/ThemePickerDropdown.tsx';

export { ToastContainer } from './components/ToastContainer.tsx';
export type { ToastContainerProps } from './components/ToastContainer.tsx';

export { UiLanguageSelect, LanguageSettingsSection } from './components/UiLanguageSelect.tsx';
export type {
  UiLanguageSelectProps,
  LanguageSettingsSectionProps,
} from './components/UiLanguageSelect.tsx';

// Hooks
export { useClipboard } from './hooks/useClipboard.ts';
export type { UseClipboardOptions } from './hooks/useClipboard.ts';

export {
  useDropdownPopover,
  computeDropdownPopoverPosition,
  isEventOutsideDropdown,
} from './hooks/useDropdownPopover.ts';
export type {
  UseDropdownPopoverOptions,
  DropdownPopoverCoords,
  ComputeDropdownPositionOptions,
} from './hooks/useDropdownPopover.ts';

export { useSidebarDrag } from './hooks/useSidebarDrag.ts';
export type { UseSidebarDragOptions } from './hooks/useSidebarDrag.ts';

export { useTabHistory } from './hooks/useTabHistory.ts';
export type { UseTabHistoryOptions, UseTabHistoryResult } from './hooks/useTabHistory.ts';

// Services & Shared Types
export { logger } from './services/logger.ts';
export type { LogLevel, LogEntry, LoggerStats, LoggerConfigureOptions } from './services/logger.ts';

export type {
  UiSettings,
  SystemFontStyle,
  SystemFontFamily,
  SystemDiagnostics,
  ToastType,
  ToastMessage,
} from './types/index.ts';

// UI Utilities & Theme Engine
export { cn } from './utils/cn.ts';

export {
  writeTextToClipboard,
  readTextFromClipboard,
  resolveCopyTitle,
  resolveCopyLabel,
} from './utils/clipboard.ts';

export { downloadTextFile } from './utils/download.ts';

export {
  CHUNK_RELOAD_STORAGE_KEY,
  CHUNK_RELOAD_COOLDOWN_MS,
  isChunkLoadError,
  importWithRetry,
  lazyWithRetry,
} from './utils/lazyWithRetry.ts';
export type { ImportRetryOptions } from './utils/lazyWithRetry.ts';

export { parseAndClampPixelValue } from './utils/pixelInput.ts';

export {
  POLISH_DIACRITICS_MAP,
  getPolishDiacriticConflict,
  canonicalizeShortcut,
  formatShortcutForDisplay,
  isModifierKey,
  normalizeKeyFromCode,
  recordShortcutFromEvent,
} from './utils/shortcutHelper.ts';
export type { ShortcutRecordResult } from './utils/shortcutHelper.ts';

export {
  DEFAULT_SIDEBAR_DRAG_CONFIG,
  calculateSidebarDragWidth,
  shouldCommitSidebarToggle,
  shouldToggleSidebarOnPointerUp,
  normalizeDragDelta,
} from './utils/sidebarDrag.ts';
export type { SidebarDragConfig } from './utils/sidebarDrag.ts';

export { soundEffects } from './utils/soundEffects.ts';

export {
  MAX_HISTORY_ENTRIES,
  LONG_PRESS_MS,
  createGenericHistory,
  pushGenericHistory,
  canGoBackHistory,
  canGoForwardHistory,
  goBackGenericHistory,
  goForwardGenericHistory,
  jumpGenericHistoryIndex,
  getBackGenericEntries,
  getForwardGenericEntries,
  isEditableTarget,
} from './utils/tabHistory.ts';
export type { GenericHistoryState, GenericHistoryItem } from './utils/tabHistory.ts';

export {
  configureThemeEngine,
  getPresetPalette,
  THEME_PRESETS,
  ACCENT_PRESETS,
  BG_PRESETS,
  FG_PRESETS,
  UI_FONTS,
  FONT_STYLES,
  CONTENT_FONTS,
  CODE_FONTS,
  FONT_FAMILY_MAP,
  CONTENT_FONT_MAP,
  CODE_FONT_MAP,
  FONT_WEIGHT_MAP,
  parseFontStyleAndWeight,
  applyThemeToDom,
  resolveCssColor,
  syncWindowThemeColor,
  exportThemeConfig,
  DEFAULT_ADVANCED_UI_SETTINGS,
  isAdvancedUiCustomized,
} from './utils/themeEngine.ts';
export type {
  ThemeEngineConfig,
  ThemePresetId,
  ThemeColorPalette,
  ThemePreset,
} from './utils/themeEngine.ts';

// i18n Shared Resources & Utilities
export {
  sharedLocales,
  changeLanguage,
  getCurrentLocale,
  getCurrentDirection,
  useTranslation,
  Trans,
  i18n,
  SUPPORTED_LOCALES,
  DEFAULT_LOCALE,
  isSupportedLocale,
  normalizeLocale,
  getLocaleMetadata,
  resolveBcp47,
  formatNumber,
  parseFlexibleDate,
  formatDate,
  formatRelativeTime,
  formatAge,
  pluralizePolish,
  deepMergeTranslations,
  buildMergedLocaleResources,
  applyHtmlAttributes,
  detectInitialLocale,
  createSharedI18n,
} from './i18n/index.ts';
export type {
  SupportedLocale,
  TextDirection,
  LocaleMetadata,
  TranslationDictionary,
  LocaleDictionaries,
  DetectLocaleOptions,
  CreateSharedI18nOptions,
} from './i18n/index.ts';
