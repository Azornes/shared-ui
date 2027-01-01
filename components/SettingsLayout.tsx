import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Check, Search, X, RotateCcw, Save } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { HelpTip } from './HelpTip.tsx';
import {
  createPointerClickGuard,
  isPrimaryPointerActivation,
} from '../utils/pointerActivation.ts';

export interface SettingRowProps {
  label: React.ReactNode;
  description?: React.ReactNode;
  control: React.ReactNode;
  badge?: React.ReactNode;
  tooltipText?: string;
}

export const SettingRow: React.FC<SettingRowProps> = ({
  label,
  description,
  control,
  badge,
  tooltipText,
}) => (
  <div className={`chatgpt-setting-row ${!description ? 'is-compact' : ''}`}>
    <div className="flex-1 min-w-0 pr-4">
      <div className="text-[13.5px] font-medium text-[var(--fg-heading)] flex items-center gap-2">
        <span>{label}</span>
        {badge}
        {tooltipText && <HelpTip text={tooltipText} side="bottom" align="left" />}
      </div>
      {description && (
        <div className="text-xs text-[var(--fg-dim)] mt-0.5 leading-relaxed">{description}</div>
      )}
    </div>
    <div className="shrink-0 flex items-center gap-2">{control}</div>
  </div>
);

export interface SettingSectionProps {
  title: string;
  description?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  noCard?: boolean;
}

export const SettingSection: React.FC<SettingSectionProps> = ({
  title,
  description,
  children,
  action,
  noCard = false,
}) => (
  <div className="space-y-2 pt-1">
    <div className="flex items-center justify-between px-0.5">
      <h3 className="text-xs font-semibold text-[var(--fg-dim)] uppercase tracking-wider">
        {title}
      </h3>
      {action}
    </div>
    {description && (
      <p className="text-xs text-[var(--fg-dim)] mb-1 px-0.5 leading-relaxed">{description}</p>
    )}
    {noCard ? children : <div className="chatgpt-card">{children}</div>}
  </div>
);

export interface SettingsNavItem<TTab extends string = string> {
  id: TTab;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  keywords?: string[];
  badge?: string | number | null;
}

export interface SettingsNavGroup<TTab extends string = string> {
  group: string;
  items: SettingsNavItem<TTab>[];
}

export interface SettingsLayoutProps<TTab extends string = string> {
  title?: string;
  navGroups: SettingsNavGroup<TTab>[];
  activeTab: TTab;
  onSelectTab: (tabId: TTab) => void;
  /** Optional callback invoked on hover/focus of a settings sidebar tab to prefetch lazy chunks */
  onPrefetchTab?: (tabId: TTab) => void;
  /** Activate settings sidebar tabs immediately on primary mouse/pen pointerdown (default: true) */
  activateOnPointerDown?: boolean;
  hasUnsavedChanges?: boolean;
  savedSuccess?: boolean;
  onSave?: () => void;
  onReset?: () => void;
  saveLabel?: string;
  undoLabel?: string;
  unsavedLabel?: string;
  savedLabel?: string;
  searchPlaceholder?: string;
  /** Toggle sidebar filter input (default: true). Set false when using contentHeaderSlot quick search. */
  showSidebarSearch?: boolean;
  uiScale?: number;
  storageKey?: string;
  defaultSidebarWidth?: number;
  minSidebarWidth?: number;
  maxSidebarWidth?: number;
  sidebarFooterSlot?: React.ReactNode;
  /** Optional header slot rendered above main content (e.g. SettingsQuickSearch) */
  contentHeaderSlot?: React.ReactNode;
  contentMaxWidthClassName?: string;
  children: React.ReactNode;
}

export function SettingsLayout<TTab extends string = string>({
  title,
  navGroups,
  activeTab,
  onSelectTab,
  onPrefetchTab,
  activateOnPointerDown = true,
  hasUnsavedChanges = false,
  savedSuccess = false,
  onSave,
  onReset,
  saveLabel,
  undoLabel,
  unsavedLabel,
  savedLabel,
  searchPlaceholder,
  showSidebarSearch = true,
  uiScale = 1,
  storageKey = 'app_settings_sidebar_width',
  defaultSidebarWidth = 280,
  minSidebarWidth = 230,
  maxSidebarWidth = 450,
  sidebarFooterSlot,
  contentHeaderSlot,
  contentMaxWidthClassName = 'max-w-3xl',
  children,
}: SettingsLayoutProps<TTab>) {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const tabPointerGuardRef = useRef(createPointerClickGuard());

  const effectiveTitle = title ?? t('nav.settings', { defaultValue: 'Ustawienia' });
  const effectiveSaveLabel = saveLabel ?? t('settings.saveSettings', { defaultValue: 'Zapisz ustawienia' });
  const effectiveUndoLabel = undoLabel ?? t('settings.undo', { defaultValue: 'Cofnij' });
  const effectiveUnsavedLabel = unsavedLabel ?? t('settings.unsavedChanges', { defaultValue: 'Niezapisane' });
  const effectiveSavedLabel = savedLabel ?? t('common.saved', { defaultValue: 'Zapisano' });
  const effectiveSearchPlaceholder =
    searchPlaceholder ?? t('settings.searchPlaceholder', { defaultValue: 'Wyszukaj...' });

  const [sidebarWidth, setSidebarWidth] = useState<number>(() => {
    if (typeof window === 'undefined') return defaultSidebarWidth;
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed >= minSidebarWidth && parsed <= maxSidebarWidth) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return defaultSidebarWidth;
  });

  const [isResizingSidebar, setIsResizingSidebar] = useState(false);
  const [isResizerHovered, setIsResizerHovered] = useState(false);
  const resizeStartXRef = useRef(0);
  const resizeStartWidthRef = useRef(defaultSidebarWidth);

  const handleResizerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizingSidebar(true);
    resizeStartXRef.current = e.clientX;
    resizeStartWidthRef.current = sidebarWidth;
    if (typeof document !== 'undefined') {
      document.body.classList.add('resizing-sidebar');
    }
  };

  const handleResizerKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setSidebarWidth((w) => Math.max(minSidebarWidth, w - 10));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setSidebarWidth((w) => Math.min(maxSidebarWidth, w + 10));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setSidebarWidth(defaultSidebarWidth);
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(storageKey, String(sidebarWidth));
    } catch {
      // ignore
    }
  }, [sidebarWidth, storageKey]);

  useEffect(() => {
    if (!isResizingSidebar) return;

    const isRtl = typeof document !== 'undefined' && document.documentElement.dir === 'rtl';

    const handlePointerMove = (e: PointerEvent) => {
      const rawDeltaX = e.clientX - resizeStartXRef.current;
      const deltaX = isRtl ? -rawDeltaX : rawDeltaX;
      const newWidth = Math.max(
        minSidebarWidth,
        Math.min(maxSidebarWidth, resizeStartWidthRef.current + deltaX)
      );
      setSidebarWidth(newWidth);
    };

    const handlePointerUp = () => {
      setIsResizingSidebar(false);
      if (typeof document !== 'undefined') {
        document.body.classList.remove('resizing-sidebar');
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [isResizingSidebar, minSidebarWidth, maxSidebarWidth]);

  useEffect(() => {
    return () => {
      if (typeof document !== 'undefined') {
        document.body.classList.remove('resizing-sidebar');
      }
    };
  }, []);

  const filteredNavGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return navGroups;
    return navGroups
      .map((group) => ({
        ...group,
        items: group.items.filter(
          (item) =>
            item.label.toLowerCase().includes(q) ||
            group.group.toLowerCase().includes(q) ||
            (item.keywords?.some((k) => k.toLowerCase().includes(q)) ?? false)
        ),
      }))
      .filter((group) => group.items.length > 0);
  }, [navGroups, searchQuery]);

  const effectiveSidebarWidth = Math.round(sidebarWidth * Math.max(1, uiScale));

  return (
    <div className="flex h-full w-full overflow-hidden bg-[var(--bg)] text-[var(--fg)]">
      <div
        className="chatgpt-settings-sidebar"
        style={{
          width: `${effectiveSidebarWidth}px`,
          minWidth: `${effectiveSidebarWidth}px`,
          maxWidth: `${effectiveSidebarWidth}px`,
        }}
      >
        <div className="p-3.5 pb-2 flex flex-col gap-2.5">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-base font-bold text-[var(--fg-heading)] tracking-tight">
              {effectiveTitle}
            </h2>
            {hasUnsavedChanges && (
              <span className="text-xs font-medium text-[var(--accent)] flex items-center gap-1 animate-pulse">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
                {effectiveUnsavedLabel}
              </span>
            )}
            {savedSuccess && (
              <span className="text-xs font-medium text-[var(--c-new)] flex items-center gap-1">
                <Check size={12} />
                {effectiveSavedLabel}
              </span>
            )}
          </div>

          {showSidebarSearch && (
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={effectiveSearchPlaceholder}
                className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-[var(--control-bg)]/60 border border-[var(--border)] rounded-lg text-[var(--fg)] placeholder-[var(--fg-dim)] outline-none focus:border-[var(--accent)] transition-all"
              />
              <Search
                size={14}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--fg-dim)] pointer-events-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--fg-dim)] hover:text-[var(--fg)] p-0.5 cursor-pointer"
                  title={t('settings.clearSearch', { defaultValue: 'Wyczyść wyszukiwanie' })}
                >
                  <X size={12} />
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-2 py-1 space-y-3.5 select-none">
          {filteredNavGroups.map((group) => (
            <div key={group.group} className="space-y-0.5">
              <div className="text-xs font-semibold text-[var(--fg-dim)]/70 uppercase tracking-wider px-2.5 py-1 select-none">
                {group.group}
              </div>
              {group.items.map((item) => {
                const IconComponent = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => onPrefetchTab?.(item.id)}
                    onFocus={() => onPrefetchTab?.(item.id)}
                    onPointerDown={(e) => {
                      if (!activateOnPointerDown || !isPrimaryPointerActivation(e)) {
                        return;
                      }
                      tabPointerGuardRef.current.markActivated(item.id);
                      onSelectTab(item.id);
                    }}
                    onClick={(e) => {
                      if (
                        activateOnPointerDown &&
                        tabPointerGuardRef.current.shouldIgnoreClick(item.id, e.detail)
                      ) {
                        return;
                      }
                      onSelectTab(item.id);
                    }}
                    className={`chatgpt-nav-item ${isActive ? 'active' : ''}`}
                    title={item.label}
                  >
                    <IconComponent
                      size={16}
                      className={`shrink-0 ${isActive ? 'text-[var(--accent)]' : 'text-[var(--fg-dim)]'}`}
                    />
                    <span className="flex-1 truncate text-left">{item.label}</span>
                    {item.badge != null && item.badge !== '' && (
                      <span
                        className={`text-xs px-1.5 py-0.5 rounded font-mono font-medium shrink-0 max-w-[86px] truncate ${
                          isActive
                            ? 'bg-[var(--accent)]/15 text-[var(--accent)]'
                            : 'bg-[var(--border)]/40 text-[var(--fg-dim)]'
                        }`}
                        title={typeof item.badge === 'string' ? item.badge : undefined}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {(onSave || onReset || sidebarFooterSlot) && (
          <div className="p-3 border-t border-[var(--border)] flex flex-col gap-2">
            {sidebarFooterSlot}
            {(onSave || onReset) && (
              <div className="flex items-center gap-2">
                {hasUnsavedChanges && onReset && (
                  <button
                    type="button"
                    onClick={onReset}
                    className="btn-secondary flex-1 py-1 text-xs flex items-center justify-center gap-1.5"
                    title={effectiveUndoLabel}
                  >
                    <RotateCcw size={12} />
                    <span>{effectiveUndoLabel}</span>
                  </button>
                )}
                {onSave && (
                  <button
                    type="button"
                    onClick={onSave}
                    className="btn-primary flex-1 py-1.5 text-xs flex items-center justify-center gap-1.5 shadow-xs"
                    title={effectiveSaveLabel}
                  >
                    <Save size={13} />
                    <span>{effectiveSaveLabel}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize settings sidebar"
          tabIndex={0}
          className={`settings-sidebar-resize-handle ${isResizingSidebar ? 'is-dragging' : ''} ${
            isResizerHovered ? 'is-hovered' : ''
          }`}
          onPointerDown={handleResizerPointerDown}
          onDoubleClick={() => setSidebarWidth(defaultSidebarWidth)}
          onKeyDown={handleResizerKeyDown}
          onMouseEnter={() => setIsResizerHovered(true)}
          onMouseLeave={() => setIsResizerHovered(false)}
          title={t('nav.dragToResize', {
            defaultValue: `Przeciągnij, aby zmienić szerokość panelu. Kliknij dwukrotnie, aby zresetować (${defaultSidebarWidth}px).`,
          })}
        >
          <div className="settings-sidebar-resize-handle-bar" />
        </div>
      </div>

      <div className="flex-1 h-full overflow-y-auto px-8 py-7 bg-[var(--bg)]">
        <div className={`${contentMaxWidthClassName} mx-auto space-y-7`}>
          {contentHeaderSlot}
          {children}
        </div>
      </div>
    </div>
  );
}
