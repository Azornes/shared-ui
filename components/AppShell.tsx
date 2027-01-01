import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronsLeft, ChevronsRight, PanelLeftOpen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ToastMessage } from '../types/index.ts';
import { useSidebarDrag } from '../hooks/useSidebarDrag.ts';
import {
  buildSidebarMeasurementKey,
  computeSmartSidebarBounds,
} from '../utils/sidebarDrag.ts';
import {
  createPointerClickGuard,
  isPrimaryPointerActivation,
} from '../utils/pointerActivation.ts';
import { GlobalTooltip } from './GlobalTooltip.tsx';
import { ToastContainer } from './ToastContainer.tsx';

export interface SidebarNavItem<TId extends string = string> {
  id: TId;
  label: string;
  icon: React.ReactNode;
  tooltip?: string;
  badge?: string | number | null;
  testId?: string;
  disabled?: boolean;
  onClick?: () => void;
  /** Optional per-item prefetch callback invoked on hover/focus */
  onPrefetch?: () => void;
}

export interface AppShellProps<TId extends string = string> {
  theme: 'dark' | 'light';
  brandLogo: React.ReactNode;
  brandTitle?: string;
  brandSubtitle?: string;
  brandTooltip?: string;
  onBrandClick?: () => void;
  navItems: SidebarNavItem<TId>[];
  activeNavId?: TId;
  onSelectNav?: (id: TId) => void;
  /** Optional callback invoked when a sidebar item is hovered or focused to prefetch lazy chunks */
  onPrefetchNav?: (id: TId) => void;
  /** Activate sidebar navigation items immediately on primary mouse/pen pointerdown (default: true) */
  activateOnPointerDown?: boolean;
  topBar?: React.ReactNode;
  footerSlot?: React.ReactNode | ((isEffectiveCollapsed: boolean) => React.ReactNode);
  sidebarStoragePrefix?: string;
  defaultSidebarWidth?: number;
  /** Automatically measures button labels & badges to fit width and cap maximum drag width (default: true) */
  autoSizeSidebar?: boolean;
  /** Hard upper width limit in pixels for expanded sidebar (default: 320) */
  maxSidebarWidth?: number;
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  toast?: ToastMessage | null;
  onDismissToast?: () => void;
  toastExtraActions?: React.ReactNode | ((toast: ToastMessage) => React.ReactNode);
  modalsSlot?: React.ReactNode;
  children: React.ReactNode;
}

function measureNodeTextWidth(node: Element): number {
  if (typeof document === 'undefined' || !document.createRange) {
    return node.getBoundingClientRect().width;
  }
  const range = document.createRange();
  range.selectNodeContents(node);
  return range.getBoundingClientRect().width;
}

function measureLabelGroupWidth(labelEl: Element): number {
  const style = window.getComputedStyle(labelEl);
  const padX =
    (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
  const children = Array.from(labelEl.children);
  if (children.length === 0) {
    return measureNodeTextWidth(labelEl) + padX;
  }

  let innerWidth = 0;
  for (const child of children) {
    const childStyle = window.getComputedStyle(child);
    const marginX =
      (parseFloat(childStyle.marginLeft) || 0) + (parseFloat(childStyle.marginRight) || 0);
    if (child.children.length === 0) {
      const padBorder =
        (parseFloat(childStyle.paddingLeft) || 0) +
        (parseFloat(childStyle.paddingRight) || 0) +
        (parseFloat(childStyle.borderLeftWidth) || 0) +
        (parseFloat(childStyle.borderRightWidth) || 0);
      innerWidth += measureNodeTextWidth(child) + padBorder + marginX;
    } else {
      innerWidth += child.getBoundingClientRect().width + marginX;
    }
  }
  const gap = Math.max(0, children.length - 1) * 8;
  return innerWidth + gap + padX;
}

function measureSidebarIntrinsicWidth(sidebarEl: HTMLElement): number | null {
  if (typeof window === 'undefined' || sidebarEl.classList.contains('collapsed')) {
    return null;
  }

  let maxRowWidth = 0;
  const items = sidebarEl.querySelectorAll('.sidebar-nav-item');
  items.forEach((item) => {
    let rowWidth = 0;
    for (const child of Array.from(item.children)) {
      if (child.classList.contains('nav-item-label')) {
        rowWidth += measureLabelGroupWidth(child);
      } else if (child.classList.contains('nav-item-badge')) {
        if (!child.classList.contains('badge-dot')) {
          rowWidth += child.getBoundingClientRect().width + 14;
        }
      } else {
        rowWidth += child.getBoundingClientRect().width;
      }
    }
    if (rowWidth > maxRowWidth) {
      maxRowWidth = rowWidth;
    }
  });

  const brandTitleEl = sidebarEl.querySelector('.sidebar-title');
  let minHeaderWidth = 0;
  if (brandTitleEl) {
    const logoWidth = sidebarEl.querySelector('.sidebar-logo')?.getBoundingClientRect().width || 36;
    const toggleWidth =
      sidebarEl.querySelector('.sidebar-toggle-btn')?.getBoundingClientRect().width || 24;
    const titleTextWidth = measureNodeTextWidth(brandTitleEl);
    minHeaderWidth = logoWidth + 8 + 12 + titleTextWidth + toggleWidth + 24 + 12;
  }

  if (maxRowWidth <= 0 && minHeaderWidth <= 0) {
    return null;
  }

  const navDerivedWidth = maxRowWidth > 0 ? maxRowWidth + 40 : 0;
  return Math.ceil(Math.max(navDerivedWidth, minHeaderWidth));
}

export function AppShell<TId extends string = string>({
  theme,
  brandLogo,
  brandTitle,
  brandSubtitle,
  brandTooltip,
  onBrandClick,
  navItems,
  activeNavId,
  onSelectNav,
  onPrefetchNav,
  activateOnPointerDown = true,
  topBar,
  footerSlot,
  sidebarStoragePrefix = 'app_',
  defaultSidebarWidth,
  autoSizeSidebar = true,
  maxSidebarWidth = 320,
  collapsed,
  onCollapsedChange,
  toast = null,
  onDismissToast,
  toastExtraActions,
  modalsSlot,
  children,
}: AppShellProps<TId>) {
  const { t } = useTranslation();
  const [measuredContentWidth, setMeasuredContentWidth] = useState<number | null>(null);
  const navPointerGuardRef = useRef(createPointerClickGuard());
  const measureRafRef = useRef<number | null>(null);

  const smartBounds = useMemo(
    () =>
      computeSmartSidebarBounds({
        contentWidth: autoSizeSidebar ? measuredContentWidth : null,
        defaultWidth: defaultSidebarWidth,
        hardMaxWidth: maxSidebarWidth,
      }),
    [autoSizeSidebar, measuredContentWidth, defaultSidebarWidth, maxSidebarWidth]
  );

  const dragConfig = useMemo(
    () => ({
      expandedWidth: smartBounds.optimalWidth,
      minExpandedWidth: smartBounds.minWidth,
      maxExpandedWidth: smartBounds.maxWidth,
    }),
    [smartBounds.optimalWidth, smartBounds.minWidth, smartBounds.maxWidth]
  );

  const {
    sidebarRef,
    isCollapsed,
    toggleCollapse,
    isEffectiveCollapsed,
    customSidebarWidth,
    isDragging,
    dragWidth,
    collapsePending,
    isHandleHovered,
    setIsHandleHovered,
    handlePointerDown,
    handleDoubleClick,
    handleKeyDown,
  } = useSidebarDrag({
    storagePrefix: sidebarStoragePrefix,
    config: dragConfig,
    collapsed,
    onCollapsedChange,
  });

  const navMeasurementKey = useMemo(
    () => buildSidebarMeasurementKey(navItems),
    [navItems]
  );

  useLayoutEffect(() => {
    if (!autoSizeSidebar || isCollapsed || isDragging) return;
    const el = sidebarRef.current;
    if (!el) return;
    const nextWidth = measureSidebarIntrinsicWidth(el);
    if (nextWidth !== null) {
      setMeasuredContentWidth((prev) => (prev === nextWidth ? prev : nextWidth));
    }
  }, [
    autoSizeSidebar,
    isCollapsed,
    isDragging,
    navMeasurementKey,
    brandTitle,
    brandSubtitle,
    sidebarRef,
  ]);

  useEffect(() => {
    if (!autoSizeSidebar || isCollapsed || isDragging) return;
    const el = sidebarRef.current;
    if (!el || typeof window === 'undefined') return;

    const runMeasure = () => {
      measureRafRef.current = null;
      if (isDragging || el.classList.contains('collapsed')) return;
      const nextWidth = measureSidebarIntrinsicWidth(el);
      if (nextWidth !== null) {
        setMeasuredContentWidth((prev) => (prev === nextWidth ? prev : nextWidth));
      }
    };

    const scheduleRemeasure = () => {
      if (measureRafRef.current !== null) return;
      if (typeof window.requestAnimationFrame === 'function') {
        measureRafRef.current = window.requestAnimationFrame(runMeasure);
      } else {
        runMeasure();
      }
    };

    let observer: MutationObserver | undefined;
    let docObserver: MutationObserver | undefined;
    if (typeof MutationObserver !== 'undefined') {
      observer = new MutationObserver(scheduleRemeasure);
      observer.observe(el, {
        childList: true,
        subtree: true,
        characterData: true,
      });

      docObserver = new MutationObserver(scheduleRemeasure);
      docObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['style', 'dir'],
      });
    }

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!controller?.signal.aborted) scheduleRemeasure();
      });
    }

    return () => {
      if (measureRafRef.current !== null && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(measureRafRef.current);
        measureRafRef.current = null;
      }
      controller?.abort();
      observer?.disconnect();
      docObserver?.disconnect();
    };
  }, [autoSizeSidebar, isCollapsed, isDragging, sidebarRef]);

  const resolvedFooter =
    typeof footerSlot === 'function' ? footerSlot(isEffectiveCollapsed) : footerSlot;

  const sidebarStyle: React.CSSProperties | undefined =
    dragWidth !== null
      ? {
          width: `${dragWidth}px`,
          minWidth: `${dragWidth}px`,
          maxWidth: `${dragWidth}px`,
          transition: 'none',
        }
      : isCollapsed
      ? undefined
      : customSidebarWidth !== null
      ? {
          width: `${customSidebarWidth}px`,
          minWidth: `${customSidebarWidth}px`,
          maxWidth: `${customSidebarWidth}px`,
        }
      : ({ '--sidebar-width': `${smartBounds.optimalWidth}px` } as React.CSSProperties);

  return (
    <div className="app-container" data-theme={theme}>
      <GlobalTooltip />

      {topBar}

      <div className="app-body">
        <aside
          ref={sidebarRef}
          className={`app-sidebar ${isEffectiveCollapsed ? 'collapsed' : ''} ${
            isDragging ? 'is-resizing' : ''
          }`}
          aria-label="Sidebar Navigation"
          style={sidebarStyle}
        >
          <div className="sidebar-header">
            <div
              className="sidebar-brand"
              onClick={() => (isEffectiveCollapsed ? toggleCollapse() : onBrandClick?.())}
              title={
                isEffectiveCollapsed
                  ? t('nav.expandSidebar', { defaultValue: 'Kliknij, aby rozwinąć panel' })
                  : brandTooltip || brandTitle || brandSubtitle
              }
            >
              <div className="sidebar-logo">
                {brandLogo}
                {isEffectiveCollapsed && (
                  <PanelLeftOpen className="sidebar-logo-hover-icon" size={18} />
                )}
              </div>
              {(brandTitle || brandSubtitle) && (
                <div className="sidebar-brand-text">
                  {brandTitle && <span className="sidebar-title">{brandTitle}</span>}
                  {brandSubtitle && <span className="sidebar-subtitle">{brandSubtitle}</span>}
                </div>
              )}
            </div>

            <button
              type="button"
              className="sidebar-toggle-btn"
              onClick={toggleCollapse}
              title={t('nav.collapseSidebar', { defaultValue: 'Zwiń panel boczny' })}
              aria-label={t('nav.collapseSidebar', { defaultValue: 'Zwiń panel boczny' })}
            >
              <ChevronsLeft size={14} className="rtl:rotate-180" />
            </button>
          </div>

          <nav className="sidebar-nav">
            <div className="sidebar-nav-list">
              {navItems.map((item) => {
                const isActive = activeNavId === item.id;
                const tooltipText = isEffectiveCollapsed
                  ? item.tooltip ??
                    (item.badge != null && item.badge !== ''
                      ? `${item.label} (${item.badge})`
                      : item.label)
                  : item.tooltip;

                const activateItem = () => {
                  if (item.onClick) {
                    item.onClick();
                  } else {
                    onSelectNav?.(item.id);
                  }
                };
                const triggerPrefetch = () => {
                  if (item.disabled) return;
                  item.onPrefetch?.();
                  onPrefetchNav?.(item.id);
                };

                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={item.disabled}
                    data-testid={item.testId}
                    className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
                    onMouseEnter={triggerPrefetch}
                    onFocus={triggerPrefetch}
                    onPointerDown={(e) => {
                      if (!activateOnPointerDown || item.disabled || !isPrimaryPointerActivation(e)) {
                        return;
                      }
                      navPointerGuardRef.current.markActivated(item.id);
                      activateItem();
                    }}
                    onClick={(e) => {
                      if (item.disabled) return;
                      if (
                        activateOnPointerDown &&
                        navPointerGuardRef.current.shouldIgnoreClick(item.id, e.detail)
                      ) {
                        return;
                      }
                      activateItem();
                    }}
                    title={tooltipText}
                  >
                    <span className="nav-item-icon">{item.icon}</span>
                    <span className="nav-item-label">{item.label}</span>
                    {item.badge != null && item.badge !== '' && item.badge !== 0 && (
                      <span className={`nav-item-badge ${isEffectiveCollapsed ? 'badge-dot' : ''}`}>
                        {!isEffectiveCollapsed ? item.badge : ''}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </nav>

          {resolvedFooter && <div className="sidebar-footer">{resolvedFooter}</div>}

          <div
            role="separator"
            aria-orientation="vertical"
            aria-label={
              isCollapsed
                ? t('nav.expandSidebar', { defaultValue: 'Przeciągnij lub kliknij, aby rozwinąć' })
                : t('nav.collapseSidebar', { defaultValue: 'Przeciągnij lub kliknij, aby zwinąć' })
            }
            tabIndex={0}
            className={`sidebar-resize-handle ${isDragging ? 'is-dragging' : ''} ${
              isHandleHovered ? 'is-hovered' : ''
            }`}
            onPointerDown={handlePointerDown}
            onDoubleClick={handleDoubleClick}
            onKeyDown={handleKeyDown}
            onMouseEnter={() => setIsHandleHovered(true)}
            onMouseLeave={() => setIsHandleHovered(false)}
            title={t('nav.dragToResize', {
              defaultValue: 'Przeciągnij lub kliknij dwukrotnie, aby zwinąć/rozwinąć',
            })}
          >
            <div className="sidebar-resize-handle-bar" />
            {isDragging && (
              <div className={`sidebar-resize-indicator ${collapsePending ? 'pending' : ''}`}>
                {isCollapsed ? (
                  <ChevronsRight size={14} className="rtl:rotate-180" />
                ) : (
                  <ChevronsLeft size={14} className="rtl:rotate-180" />
                )}
              </div>
            )}
          </div>
        </aside>

        <div className="main-viewport">{children}</div>
      </div>

      {onDismissToast && (
        <ToastContainer
          toast={toast}
          onDismiss={onDismissToast}
          extraActions={toastExtraActions}
        />
      )}

      {modalsSlot}
    </div>
  );
}
