export interface SidebarDragConfig {
  /** Width in pixels when the sidebar is collapsed (default: 68) */
  collapsedWidth: number;
  /** Width in pixels when the sidebar is expanded (default: 180) */
  expandedWidth: number;
  /** Minimum width in pixels when the sidebar is expanded (default: 164) */
  minExpandedWidth: number;
  /** Maximum allowed width in pixels when the sidebar is expanded (default: 320) */
  maxExpandedWidth: number;
  /** Minimum drag distance along the axis required to trigger toggle upon release (default: 25) */
  dragThreshold: number;
  /** If dragged below this width when expanded, commit collapse upon release (default: 130) */
  widthCollapseThreshold: number;
  /** If dragged above this width when collapsed, commit expand upon release (default: 110) */
  widthExpandThreshold: number;
}

export const DEFAULT_SIDEBAR_DRAG_CONFIG: SidebarDragConfig = {
  collapsedWidth: 68,
  expandedWidth: 180,
  minExpandedWidth: 164,
  maxExpandedWidth: 320,
  dragThreshold: 25,
  widthCollapseThreshold: 130,
  widthExpandThreshold: 110,
};

export interface SmartSidebarBoundsInput {
  /** Intrinsic pixel width measured from sidebar navigation items/header, or null before measurement */
  contentWidth: number | null;
  /** Explicit initial/default width preference from the host app */
  defaultWidth?: number;
  /** Minimum expanded width floor (default: 164) */
  minWidth?: number;
  /** Hard upper safety cap for any expanded sidebar (default: 320) */
  hardMaxWidth?: number;
  /** Extra drag wiggle room allowed beyond exact content width (default: 24) */
  extraDragAllowance?: number;
}

export interface SmartSidebarBounds {
  minWidth: number;
  optimalWidth: number;
  maxWidth: number;
}

export function clampSidebarExpandedWidth(
  width: number,
  minExpandedWidth: number = DEFAULT_SIDEBAR_DRAG_CONFIG.minExpandedWidth,
  maxExpandedWidth: number = DEFAULT_SIDEBAR_DRAG_CONFIG.maxExpandedWidth
): number {
  const safeMin = Math.round(minExpandedWidth);
  const safeMax = Math.max(safeMin, Math.round(maxExpandedWidth));
  if (!Number.isFinite(width)) return safeMin;
  return Math.max(safeMin, Math.min(safeMax, Math.round(width)));
}

export function computeSmartSidebarBounds({
  contentWidth,
  defaultWidth,
  minWidth = DEFAULT_SIDEBAR_DRAG_CONFIG.minExpandedWidth,
  hardMaxWidth = DEFAULT_SIDEBAR_DRAG_CONFIG.maxExpandedWidth,
  extraDragAllowance = 24,
}: SmartSidebarBoundsInput): SmartSidebarBounds {
  const safeMin = Math.max(140, Math.round(minWidth));
  const safeHardMax = Math.max(safeMin, Math.round(hardMaxWidth));
  const safeExtra = Math.max(0, Math.round(extraDragAllowance));
  const preferredBase =
    defaultWidth !== undefined && Number.isFinite(defaultWidth)
      ? clampSidebarExpandedWidth(defaultWidth, safeMin, safeHardMax)
      : 180;

  if (contentWidth === null || !Number.isFinite(contentWidth) || contentWidth <= 0) {
    return {
      minWidth: safeMin,
      optimalWidth: preferredBase,
      maxWidth: clampSidebarExpandedWidth(
        Math.max(preferredBase + safeExtra, 240),
        preferredBase,
        safeHardMax
      ),
    };
  }

  const measuredCeil = Math.ceil(contentWidth);
  const optimalWidth = clampSidebarExpandedWidth(
    defaultWidth !== undefined ? Math.max(preferredBase, measuredCeil) : Math.max(176, measuredCeil),
    safeMin,
    safeHardMax
  );
  const maxWidth = clampSidebarExpandedWidth(
    optimalWidth + safeExtra,
    optimalWidth,
    safeHardMax
  );

  return {
    minWidth: safeMin,
    optimalWidth,
    maxWidth,
  };
}

export function calculateSidebarDragWidth(
  dragDistance: number,
  startWidth: number,
  _isCollapsed: boolean,
  config: Partial<SidebarDragConfig> = {}
): number {
  const c = { ...DEFAULT_SIDEBAR_DRAG_CONFIG, ...config };
  const safeMax = Math.max(c.collapsedWidth, c.maxExpandedWidth);
  const rawWidth = startWidth + dragDistance;
  return Math.max(c.collapsedWidth, Math.min(safeMax, Math.round(rawWidth)));
}

export function shouldCommitSidebarToggle(
  dragDistance: number,
  currentWidth: number,
  wasCollapsed: boolean,
  config: Partial<SidebarDragConfig> = {}
): boolean {
  const c = { ...DEFAULT_SIDEBAR_DRAG_CONFIG, ...config };

  if (wasCollapsed) {
    return dragDistance >= c.dragThreshold || currentWidth >= c.widthExpandThreshold;
  } else {
    return dragDistance <= -c.dragThreshold || currentWidth <= c.widthCollapseThreshold;
  }
}

export function shouldToggleSidebarOnPointerUp(
  hasMoved: boolean,
  dragDistance: number,
  currentWidth: number,
  wasCollapsed: boolean,
  config: Partial<SidebarDragConfig> = {}
): boolean {
  if (!hasMoved) {
    return true;
  }
  return shouldCommitSidebarToggle(dragDistance, currentWidth, wasCollapsed, config);
}

export function normalizeDragDelta(rawDeltaX: number, isRtl: boolean = false): number {
  return isRtl ? -rawDeltaX : rawDeltaX;
}

export interface SidebarMeasurementItemLike {
  id: string;
  label: string;
  badge?: string | number | null;
}

/**
 * Builds a stable string signature from sidebar item text/badges so intrinsic
 * width measurement only re-runs when rendered sidebar content actually changes,
 * rather than on every `navItems` array reference update.
 */
export function buildSidebarMeasurementKey(
  navItems: readonly SidebarMeasurementItemLike[]
): string {
  return navItems
    .map((item) => `${item.id}\0${item.label}\0${item.badge ?? ''}`)
    .join('\n');
}
