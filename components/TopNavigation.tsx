import React, { useState, useRef, useEffect, useCallback, useId } from 'react';
import { ArrowLeft, ArrowRight, ChevronRight } from 'lucide-react';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { useTranslation } from 'react-i18next';
import { LONG_PRESS_MS, isEditableTarget } from '../utils/tabHistory.ts';
import {
  createPointerClickGuard,
  isPrimaryPointerActivation,
} from '../utils/pointerActivation.ts';

export interface TopNavigationBreadcrumb {
  label: string;
  icon?: React.ReactNode;
  onClick?: () => void;
}

export interface TopNavigationHistoryEntry {
  index: number;
  label: string;
  icon?: React.ReactNode;
}

export interface TopNavigationProps {
  brandTitle: string;
  brandSubtitle?: string;
  onBrandClick?: () => void;
  activeIcon?: React.ReactNode;
  breadcrumbs?: TopNavigationBreadcrumb[];
  canGoBack?: boolean;
  canGoForward?: boolean;
  onGoBack?: () => void;
  onGoForward?: () => void;
  onJumpToHistoryIndex?: (index: number) => void;
  backEntries?: TopNavigationHistoryEntry[];
  forwardEntries?: TopNavigationHistoryEntry[];
  leftActions?: React.ReactNode;
  rightActions?: React.ReactNode;
  showHistoryControls?: boolean;
  showWindowControls?: boolean;
  /** Activate clickable breadcrumbs and brand button immediately on primary mouse/pen pointerdown (default: true) */
  activateBreadcrumbsOnPointerDown?: boolean;
}

function getTauriWindow(): ReturnType<typeof getCurrentWindow> | null {
  if (typeof window === 'undefined') return null;
  const internals = (
    globalThis as unknown as {
      __TAURI_INTERNALS__?: { metadata?: { currentWindow?: { label?: string } } };
    }
  ).__TAURI_INTERNALS__;
  if (!internals?.metadata?.currentWindow?.label) return null;
  try {
    return getCurrentWindow();
  } catch {
    return null;
  }
}

export const TopNavigation: React.FC<TopNavigationProps> = ({
  brandTitle,
  brandSubtitle,
  onBrandClick,
  activeIcon,
  breadcrumbs = [],
  canGoBack = false,
  canGoForward = false,
  onGoBack = () => {},
  onGoForward = () => {},
  onJumpToHistoryIndex = () => {},
  backEntries = [],
  forwardEntries = [],
  leftActions,
  rightActions,
  showHistoryControls = true,
  showWindowControls = true,
  activateBreadcrumbsOnPointerDown = true,
}) => {
  const { t } = useTranslation();
  const [historyMenu, setHistoryMenu] = useState<'back' | 'forward' | null>(null);
  const [isMaximized, setIsMaximized] = useState(false);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isLongPressRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const breadcrumbPointerGuardRef = useRef(createPointerClickGuard());
  const backMenuId = useId();
  const forwardMenuId = useId();

  useEffect(() => {
    let unlisten: (() => void) | undefined;
    const win = getTauriWindow();
    if (win) {
      win.isMaximized().then(setIsMaximized).catch(() => {});
      win
        .onResized(() => {
          win.isMaximized().then(setIsMaximized).catch(() => {});
        })
        .then((un) => {
          unlisten = un;
        })
        .catch(() => {});
    }

    return () => {
      unlisten?.();
    };
  }, []);

  const handleMinimize = useCallback(() => {
    void getTauriWindow()?.minimize().catch(() => {});
  }, []);

  const handleToggleMaximize = useCallback(async () => {
    try {
      const win = getTauriWindow();
      if (!win) return;
      await win.toggleMaximize();
      const max = await win.isMaximized();
      setIsMaximized(max);
    } catch {
      // ignore outside Tauri
    }
  }, []);

  const handleClose = useCallback(() => {
    void getTauriWindow()?.close().catch(() => {});
  }, []);

  const clearHoldTimer = useCallback(() => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }, []);

  const closeHistoryMenu = useCallback(() => {
    setHistoryMenu(null);
    clearHoldTimer();
    isLongPressRef.current = false;
  }, [clearHoldTimer]);

  const handleNavPointerDown = useCallback(
    (type: 'back' | 'forward', e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0) return;
      isLongPressRef.current = false;
      clearHoldTimer();

      holdTimerRef.current = setTimeout(() => {
        isLongPressRef.current = true;
        setHistoryMenu(type);
      }, LONG_PRESS_MS);
    },
    [clearHoldTimer]
  );

  const handleNavPointerUp = useCallback(() => {
    clearHoldTimer();
  }, [clearHoldTimer]);

  const handleNavPointerLeave = useCallback(() => {
    clearHoldTimer();
  }, [clearHoldTimer]);

  const handleNavClick = useCallback(
    (type: 'back' | 'forward') => {
      if (isLongPressRef.current) {
        isLongPressRef.current = false;
        return;
      }
      if (historyMenu) {
        closeHistoryMenu();
        return;
      }
      if (type === 'back') {
        if (canGoBack) onGoBack();
      } else {
        if (canGoForward) onGoForward();
      }
    },
    [canGoBack, canGoForward, closeHistoryMenu, historyMenu, onGoBack, onGoForward]
  );

  const handleNavContextMenu = useCallback(
    (type: 'back' | 'forward', e: React.MouseEvent<HTMLButtonElement>) => {
      e.preventDefault();
      clearHoldTimer();
      if (
        (type === 'back' && canGoBack && backEntries.length > 0) ||
        (type === 'forward' && canGoForward && forwardEntries.length > 0)
      ) {
        setHistoryMenu(type);
      }
    },
    [backEntries.length, canGoBack, canGoForward, clearHoldTimer, forwardEntries.length]
  );

  const handleSelectHistoryEntry = useCallback(
    (index: number) => {
      closeHistoryMenu();
      onJumpToHistoryIndex(index);
    },
    [closeHistoryMenu, onJumpToHistoryIndex]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && historyMenu) {
        closeHistoryMenu();
        return;
      }

      if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && !isEditableTarget(e.target)) {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          if (canGoBack) onGoBack();
          return;
        }
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          if (canGoForward) onGoForward();
          return;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canGoBack, canGoForward, closeHistoryMenu, historyMenu, onGoBack, onGoForward]);

  useEffect(() => {
    if (!historyMenu) return;

    const handlePointerDownOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        closeHistoryMenu();
      }
    };

    window.addEventListener('mousedown', handlePointerDownOutside);
    return () => window.removeEventListener('mousedown', handlePointerDownOutside);
  }, [closeHistoryMenu, historyMenu]);

  const renderHistoryDropdown = (
    menuId: string,
    title: string,
    entries: TopNavigationHistoryEntry[]
  ) => (
    <div
      id={menuId}
      className="absolute right-0 top-full mt-1.5 z-[150] min-w-64 max-w-sm rounded-xl border border-[var(--border)] bg-[var(--panel)] p-1.5 shadow-2xl animate-in fade-in zoom-in-95 duration-100"
      role="menu"
      tabIndex={-1}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--fg-dim)] border-b border-[var(--border)]/40 mb-1 pb-1">
        {title}
      </div>
      <div className="flex flex-col gap-0.5 max-h-64 overflow-y-auto custom-scrollbar">
        {entries.map((item) => (
          <button
            key={item.index}
            type="button"
            className="flex w-full items-center justify-between gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--fg)] hover:bg-[var(--panel-hover)] transition-colors cursor-pointer"
            onClick={() => handleSelectHistoryEntry(item.index)}
          >
            <div className="flex items-center gap-2 min-w-0">
              {item.icon && <span className="text-[var(--accent)] shrink-0">{item.icon}</span>}
              <span className="truncate font-medium">{item.label}</span>
            </div>
            <span className="text-[10px] font-mono text-[var(--fg-dim)] shrink-0 px-1.5 py-0.5 rounded bg-[var(--control-bg)] border border-[var(--border)]">
              #{item.index + 1}
            </span>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <header
      data-tauri-drag-region
      className="topbar w-full select-none flex items-center justify-between"
      ref={containerRef}
      onDoubleClick={handleToggleMaximize}
    >
      <div
        data-tauri-drag-region="false"
        className="flex items-center gap-2 ps-3 shrink-0 font-medium h-full min-w-0 max-w-[65%]"
      >
        <button
          type="button"
          className="flex items-center cursor-pointer select-none bg-transparent border-none p-0 text-left hover:opacity-85 transition-opacity shrink-0"
          onPointerDown={(e) => {
            if (!onBrandClick || !activateBreadcrumbsOnPointerDown || !isPrimaryPointerActivation(e)) {
              return;
            }
            breadcrumbPointerGuardRef.current.markActivated('__brand__');
            onBrandClick();
          }}
          onClick={(e) => {
            if (!onBrandClick) return;
            if (
              activateBreadcrumbsOnPointerDown &&
              breadcrumbPointerGuardRef.current.shouldIgnoreClick('__brand__', e.detail)
            ) {
              return;
            }
            onBrandClick();
          }}
          title={brandSubtitle ? `${brandTitle} - ${brandSubtitle}` : brandTitle}
        >
          <span className="font-bold text-sm tracking-tight text-[var(--fg-heading)]">
            {brandTitle}
          </span>
        </button>

        {breadcrumbs.length > 0 && (
          <>
            <div className="w-px h-3.5 bg-[var(--border)] mx-1 shrink-0" />
            <div className="flex items-center gap-1.5 min-w-0 text-xs text-[var(--fg-dim)]">
              {activeIcon && <span className="text-[var(--accent)] shrink-0 flex items-center">{activeIcon}</span>}

              {breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                const crumbKey = `crumb-${idx}`;
                return (
                  <React.Fragment key={`${crumb.label}-${idx}`}>
                    {idx > 0 && (
                      <ChevronRight size={12} className="opacity-50 shrink-0 rtl:rotate-180" />
                    )}
                    {crumb.onClick && !isLast ? (
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          if (!activateBreadcrumbsOnPointerDown || !isPrimaryPointerActivation(e)) {
                            return;
                          }
                          breadcrumbPointerGuardRef.current.markActivated(crumbKey);
                          crumb.onClick?.();
                        }}
                        onClick={(e) => {
                          if (
                            activateBreadcrumbsOnPointerDown &&
                            breadcrumbPointerGuardRef.current.shouldIgnoreClick(crumbKey, e.detail)
                          ) {
                            return;
                          }
                          crumb.onClick?.();
                        }}
                        className="inline-flex items-center gap-1 font-medium text-[var(--fg-dim)] hover:text-[var(--fg)] transition-colors cursor-pointer bg-transparent border-none p-0 truncate shrink-0"
                      >
                        {crumb.icon && (
                          <span className="text-[var(--accent)] shrink-0 flex items-center">
                            {crumb.icon}
                          </span>
                        )}
                        <span className="truncate">{crumb.label}</span>
                      </button>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1.5 font-medium truncate ${
                          isLast ? 'text-[var(--fg)]' : 'text-[var(--fg-dim)]'
                        }`}
                      >
                        {crumb.icon && idx > 0 && (
                          <span className="text-[var(--accent)] shrink-0 flex items-center">
                            {crumb.icon}
                          </span>
                        )}
                        <span className="truncate">{crumb.label}</span>
                      </span>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </>
        )}

        {leftActions}
      </div>

      <div data-tauri-drag-region className="flex-1 min-w-0 h-full cursor-default" />

      <div className="flex items-center h-full shrink-0">
        {rightActions && (
          <div data-tauri-drag-region="false" className="flex items-center gap-1 pr-1">
            {rightActions}
          </div>
        )}

        {showHistoryControls && (
          <div data-tauri-drag-region="false" className="flex items-center gap-0.5 pr-1.5">
            <div className="relative">
              <button
                type="button"
                data-testid="nav-back-button"
                className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer select-none ${
                  canGoBack
                    ? 'text-[var(--fg)] hover:bg-[var(--panel-hover)] active:bg-[var(--panel)]'
                    : 'text-[var(--fg-dim)] opacity-30 cursor-not-allowed pointer-events-none'
                }`}
                disabled={!canGoBack}
                title={t('nav.backTooltip', { defaultValue: 'Wstecz (Alt+←)' })}
                aria-label={t('nav.back', { defaultValue: 'Wstecz' })}
                aria-haspopup="menu"
                aria-expanded={historyMenu === 'back'}
                aria-controls={historyMenu === 'back' ? backMenuId : undefined}
                onClick={() => handleNavClick('back')}
                onPointerDown={(e) => handleNavPointerDown('back', e)}
                onPointerUp={handleNavPointerUp}
                onPointerLeave={handleNavPointerLeave}
                onContextMenu={(e) => handleNavContextMenu('back', e)}
              >
                <ArrowLeft size={15} className="rtl:rotate-180" />
              </button>

              {historyMenu === 'back' &&
                backEntries.length > 0 &&
                renderHistoryDropdown(
                  backMenuId,
                  t('nav.backHistoryTitle', { defaultValue: 'Historia wstecz' }),
                  backEntries
                )}
            </div>

            <div className="relative">
              <button
                type="button"
                data-testid="nav-forward-button"
                className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer select-none ${
                  canGoForward
                    ? 'text-[var(--fg)] hover:bg-[var(--panel-hover)] active:bg-[var(--panel)]'
                    : 'text-[var(--fg-dim)] opacity-30 cursor-not-allowed pointer-events-none'
                }`}
                disabled={!canGoForward}
                title={t('nav.forwardTooltip', { defaultValue: 'Dalej (Alt+→)' })}
                aria-label={t('nav.forward', { defaultValue: 'Dalej' })}
                aria-haspopup="menu"
                aria-expanded={historyMenu === 'forward'}
                aria-controls={historyMenu === 'forward' ? forwardMenuId : undefined}
                onClick={() => handleNavClick('forward')}
                onPointerDown={(e) => handleNavPointerDown('forward', e)}
                onPointerUp={handleNavPointerUp}
                onPointerLeave={handleNavPointerLeave}
                onContextMenu={(e) => handleNavContextMenu('forward', e)}
              >
                <ArrowRight size={15} className="rtl:rotate-180" />
              </button>

              {historyMenu === 'forward' &&
                forwardEntries.length > 0 &&
                renderHistoryDropdown(
                  forwardMenuId,
                  t('nav.forwardHistoryTitle', { defaultValue: 'Historia do przodu' }),
                  forwardEntries
                )}
            </div>
          </div>
        )}

        {showWindowControls && (
          <div className="flex items-stretch h-full self-stretch shrink-0" data-tauri-drag-region="false">
            <button
              type="button"
              data-testid="window-minimize"
              className="w-[46px] h-full flex items-center justify-center text-[var(--fg-dim)] hover:text-[var(--fg)] hover:bg-[var(--panel-hover)] active:bg-[var(--active-bg)] transition-colors cursor-pointer select-none"
              title={t('nav.minimize', { defaultValue: 'Minimalizuj' })}
              aria-label={t('nav.minimize', { defaultValue: 'Minimalizuj' })}
              onClick={handleMinimize}
            >
              <svg className="w-2.5 h-2.5" viewBox="0 0 10 1" fill="currentColor">
                <rect width="10" height="1" />
              </svg>
            </button>

            <button
              type="button"
              data-testid="window-maximize"
              className="w-[46px] h-full flex items-center justify-center text-[var(--fg-dim)] hover:text-[var(--fg)] hover:bg-[var(--panel-hover)] active:bg-[var(--active-bg)] transition-colors cursor-pointer select-none"
              title={
                isMaximized
                  ? t('nav.restore', { defaultValue: 'Przywróć' })
                  : t('nav.maximize', { defaultValue: 'Maksymalizuj' })
              }
              aria-label={
                isMaximized
                  ? t('nav.restore', { defaultValue: 'Przywróć' })
                  : t('nav.maximize', { defaultValue: 'Maksymalizuj' })
              }
              onClick={handleToggleMaximize}
            >
              {isMaximized ? (
                <svg className="w-2.5 h-2.5" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1">
                  <path d="M2.5 2.5V0.5H9.5V7.5H7.5" />
                  <rect x="0.5" y="2.5" width="7" height="7" />
                </svg>
              ) : (
                <svg className="w-2.5 h-2.5" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1">
                  <rect x="0.5" y="0.5" width="9" height="9" />
                </svg>
              )}
            </button>

            <button
              type="button"
              data-testid="window-close"
              className="w-[46px] h-full flex items-center justify-center text-[var(--fg-dim)] hover:text-white hover:bg-[#c42b1c] active:bg-[#b22618] transition-colors cursor-pointer select-none"
              title={t('nav.close', { defaultValue: 'Zamknij' })}
              aria-label={t('nav.close', { defaultValue: 'Zamknij' })}
              onClick={handleClose}
            >
              <svg className="w-2.5 h-2.5 stroke-current" viewBox="0 0 10 10" fill="none">
                <path d="M0.8 0.8l8.4 8.4m0-8.4l-8.4 8.4" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
