export interface SidebarDragConfig {
  /** Width in pixels when the sidebar is collapsed (default: 68) */
  collapsedWidth: number;
  /** Width in pixels when the sidebar is expanded (default: 240) */
  expandedWidth: number;
  /** Minimum drag distance along the axis required to trigger toggle upon release (default: 25) */
  dragThreshold: number;
  /** If dragged below this width when expanded, commit collapse upon release (default: 130) */
  widthCollapseThreshold: number;
  /** If dragged above this width when collapsed, commit expand upon release (default: 110) */
  widthExpandThreshold: number;
}

export const DEFAULT_SIDEBAR_DRAG_CONFIG: SidebarDragConfig = {
  collapsedWidth: 68,
  expandedWidth: 240,
  dragThreshold: 25,
  widthCollapseThreshold: 130,
  widthExpandThreshold: 110,
};

export function calculateSidebarDragWidth(
  dragDistance: number,
  startWidth: number,
  _isCollapsed: boolean,
  config: Partial<SidebarDragConfig> = {}
): number {
  const c = { ...DEFAULT_SIDEBAR_DRAG_CONFIG, ...config };
  const rawWidth = startWidth + dragDistance;
  return Math.max(c.collapsedWidth, Math.min(c.expandedWidth, Math.round(rawWidth)));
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
