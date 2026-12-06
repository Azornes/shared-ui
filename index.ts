// ============================================================================
// shared-ui public barrel exports
// ============================================================================

export { SHARED_UI_VERSION, SHARED_UI_METADATA } from './version.ts';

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
export { AboutSettingsSection } from './components/AboutSettingsSection.tsx';
export type {
  AboutSettingsSectionProps,
  AboutLinkItem,
} from './components/AboutSettingsSection.tsx';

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

export { ConfirmModal } from './components/ConfirmModal.tsx';
export type { ConfirmModalProps, ConfirmModalVariant } from './components/ConfirmModal.tsx';

export { CopyButton } from './components/CopyButton.tsx';
export type { CopyButtonProps } from './components/CopyButton.tsx';

export { DiagnosticsSettingsSection } from './components/DiagnosticsSettingsSection.tsx';
export type { DiagnosticsSettingsSectionProps } from './components/DiagnosticsSettingsSection.tsx';

export { DropzoneCard } from './components/DropzoneCard.tsx';
export type { DropzoneCardProps, DropzoneStatusMessage } from './components/DropzoneCard.tsx';

export { EmptyState } from './components/EmptyState.tsx';
export type { EmptyStateProps } from './components/EmptyState.tsx';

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
export { registerLazyTooltip } from './utils/lazyTooltip.ts';

export { HelpTip } from './components/HelpTip.tsx';
export type { HelpTipProps } from './components/HelpTip.tsx';

export { HotkeyRecorder } from './components/HotkeyRecorder.tsx';
export type { HotkeyRecorderProps } from './components/HotkeyRecorder.tsx';

export { HotkeysSettingsSection } from './components/HotkeysSettingsSection.tsx';
export type {
  HotkeysSettingsSectionProps,
  HotkeyBindingItem,
  HotkeyBindingGroup,
} from './components/HotkeysSettingsSection.tsx';

export { KeepAliveTabPanel } from './components/KeepAliveTabPanel.tsx';
export type { KeepAliveTabPanelProps } from './components/KeepAliveTabPanel.tsx';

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

export { SecretInput } from './components/SecretInput.tsx';
export type { SecretInputProps } from './components/SecretInput.tsx';

export { SettingsQuickSearch } from './components/SettingsQuickSearch.tsx';
export type { SettingsQuickSearchProps } from './components/SettingsQuickSearch.tsx';

export { Switch } from './components/Switch.tsx';
export type { SwitchProps } from './components/Switch.tsx';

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
export { useAppTheme } from './hooks/useAppTheme.ts';
export type { UseAppThemeOptions, UseAppThemeResult } from './hooks/useAppTheme.ts';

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

export { useGlobalShortcuts } from './hooks/useGlobalShortcuts.ts';
export type { UseGlobalShortcutsOptions } from './hooks/useGlobalShortcuts.ts';

export {
  useLazyTabCache,
  createTabPrefetcher,
  scheduleDeferredTabVisit,
  resolveRenderedTab,
  scheduleIdleTabWarmup,
} from './hooks/useLazyTabCache.ts';
export type {
  TabChunkLoaderMap,
  TabPrefetcher,
  TabVisitSchedulerHost,
  ScheduleTabVisitOptions,
  IdleWarmupSchedulerHost,
  ScheduleIdleWarmupOptions,
  UseLazyTabCacheOptions,
  UseLazyTabCacheResult,
} from './hooks/useLazyTabCache.ts';

export { useSidebarDrag } from './hooks/useSidebarDrag.ts';
export type { UseSidebarDragOptions } from './hooks/useSidebarDrag.ts';

export { useTabHistory } from './hooks/useTabHistory.ts';
export type { UseTabHistoryOptions, UseTabHistoryResult } from './hooks/useTabHistory.ts';

export { useToast } from './hooks/useToast.ts';
export type { UseToastOptions, UseToastResult } from './hooks/useToast.ts';

export { useResourceVersionChecks } from './hooks/useResourceVersionChecks.ts';
export type {
  ResourceVersionState,
  ResourceVersionSummary,
  UseResourceVersionChecksOptions,
  UseResourceVersionChecksResult,
} from './hooks/useResourceVersionChecks.ts';

export { useVirtualList } from './hooks/useVirtualList.ts';
export type { UseVirtualListOptions, UseVirtualListResult } from './hooks/useVirtualList.ts';

export {
  usePathDropTarget,
  isDropEventHandledByChild,
  markDropEventHandled,
} from './hooks/usePathDropTarget.ts';
export type {
  UsePathDropTargetOptions,
  UsePathDropTargetResult,
  PathDropDragProps,
} from './hooks/usePathDropTarget.ts';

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

export { deepEqualJson } from './utils/deepEqual.ts';

export { formatDiagnosticReport } from './utils/diagnosticsReport.ts';
export type { DiagnosticReportOptions } from './utils/diagnosticsReport.ts';

export { downloadTextFile } from './utils/download.ts';

export {
  parseGlobalShortcut,
  matchesGlobalShortcutEvent,
  shouldIgnoreShortcutEvent,
} from './utils/globalShortcuts.ts';
export type {
  ParsedGlobalShortcut,
  KeyboardEventLike,
  GlobalShortcutDefinition,
} from './utils/globalShortcuts.ts';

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
  isPrimaryPointerActivation,
  createPointerClickGuard,
} from './utils/pointerActivation.ts';
export type {
  PointerActivationEventLike,
  PointerClickGuard,
} from './utils/pointerActivation.ts';

export {
  normalizeSearchText,
  rankQuickSearchItems,
} from './utils/quickSearch.ts';
export type { QuickSearchItem, QuickSearchMatch } from './utils/quickSearch.ts';

export {
  POLISH_DIACRITICS_MAP,
  getPolishDiacriticConflict,
  canonicalizeShortcut,
  formatShortcutForDisplay,
  isModifierKey,
  normalizeKeyFromCode,
  recordShortcutFromEvent,
  findDuplicateShortcuts,
} from './utils/shortcutHelper.ts';
export type { ShortcutRecordResult, HotkeyBindingLike } from './utils/shortcutHelper.ts';

export {
  DEFAULT_SIDEBAR_DRAG_CONFIG,
  calculateSidebarDragWidth,
  shouldCommitSidebarToggle,
  shouldToggleSidebarOnPointerUp,
  normalizeDragDelta,
  buildSidebarMeasurementKey,
} from './utils/sidebarDrag.ts';
export type {
  SidebarDragConfig,
  SidebarMeasurementItemLike,
} from './utils/sidebarDrag.ts';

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

export {
  DEFAULT_VERSION_CACHE_TTL_MS,
  DEFAULT_VERSION_FAILURE_RETRY_MS,
  DEFAULT_VERSION_REQUEST_TIMEOUT_MS,
  DEFAULT_VERSION_PRIMARY_MAX_ATTEMPTS,
  formatVersionTag,
  parseVersionTuple,
  compareVersionStrings,
  resolveVersionStatus,
  extractGitHubRepo,
  extractVersionFromManifest,
  buildDefaultVersionSources,
  isResourceVersionCheckable,
  createResourceVersionChecker,
  defaultResourceVersionChecker,
} from './utils/versionCheck.ts';
export type {
  ResourceVersionStatus,
  VersionManifestFormat,
  VersionCheckSource,
  ResourceVersionCheckConfig,
  ResourceVersionCheckTarget,
  ResourceVersionCheckResult,
  VersionFetchLike,
  ResourceVersionCheckerOptions,
  ResourceVersionChecker,
} from './utils/versionCheck.ts';

export { calculateVirtualRange } from './utils/virtualListMath.ts';
export type { VirtualListRangeInput, VirtualListRange } from './utils/virtualListMath.ts';

export {
  decodeFileUriPath,
  normalizeDroppedPath,
  looksLikeFilesystemPath,
  isRemoteHttpUrl,
  extractPathFromDropDataTransfer,
  selectBestDropTarget,
  toLogicalViewportPoint,
  nativeDragDropCoordinator,
} from './utils/pathDrop.ts';
export type {
  DropPosition,
  NativeDropTargetRecord,
  ExtractDroppedPathOptions,
  DataTransferLike,
  DropTargetElementLike,
  DropTargetHitCandidate,
} from './utils/pathDrop.ts';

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
