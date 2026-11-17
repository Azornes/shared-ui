import React from 'react';
import { ChevronsLeft, ChevronsRight, PanelLeftOpen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ToastMessage } from '../types/index.ts';
import { useSidebarDrag } from '../hooks/useSidebarDrag.ts';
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
  topBar?: React.ReactNode;
  footerSlot?: React.ReactNode | ((isEffectiveCollapsed: boolean) => React.ReactNode);
  sidebarStoragePrefix?: string;
  defaultSidebarWidth?: number;
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  toast?: ToastMessage | null;
  onDismissToast?: () => void;
  toastExtraActions?: React.ReactNode | ((toast: ToastMessage) => React.ReactNode);
  modalsSlot?: React.ReactNode;
  children: React.ReactNode;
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
  topBar,
  footerSlot,
  sidebarStoragePrefix = 'app_',
  defaultSidebarWidth,
  collapsed,
  onCollapsedChange,
  toast = null,
  onDismissToast,
  toastExtraActions,
  modalsSlot,
  children,
}: AppShellProps<TId>) {
  const { t } = useTranslation();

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
    config:
      defaultSidebarWidth !== undefined
        ? { expandedWidth: Math.max(240, defaultSidebarWidth) }
        : undefined,
    collapsed,
    onCollapsedChange,
  });

  const resolvedFooter =
    typeof footerSlot === 'function' ? footerSlot(isEffectiveCollapsed) : footerSlot;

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
          style={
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
              : defaultSidebarWidth !== undefined
              ? ({ '--sidebar-width': `${defaultSidebarWidth}px` } as React.CSSProperties)
              : undefined
          }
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
              <ChevronsLeft size={14} />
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

                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={item.disabled}
                    data-testid={item.testId}
                    className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
                    onClick={() => {
                      if (item.onClick) {
                        item.onClick();
                      } else {
                        onSelectNav?.(item.id);
                      }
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
                {isCollapsed ? <ChevronsRight size={14} /> : <ChevronsLeft size={14} />}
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
