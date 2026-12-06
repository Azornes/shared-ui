import type React from 'react';
import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import {
  DEFAULT_SIDEBAR_DRAG_CONFIG,
  calculateSidebarDragWidth,
  clampSidebarExpandedWidth,
  shouldCommitSidebarToggle,
  shouldToggleSidebarOnPointerUp,
  normalizeDragDelta,
  type SidebarDragConfig,
} from '../utils/sidebarDrag.ts';

export interface UseSidebarDragOptions {
  storagePrefix?: string;
  config?: Partial<SidebarDragConfig>;
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
}

export function useSidebarDrag(options: UseSidebarDragOptions = {}) {
  const {
    storagePrefix = 'ocr_',
    config,
    collapsed: controlledCollapsed,
    onCollapsedChange,
  } = options;

  const mergedConfig: SidebarDragConfig = useMemo(
    () => ({
      ...DEFAULT_SIDEBAR_DRAG_CONFIG,
      ...config,
    }),
    [config]
  );

  const collapsedKey = `${storagePrefix}sidebar_collapsed`;
  const widthKey = `${storagePrefix}sidebar_width`;

  const [internalCollapsed, setInternalCollapsed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(collapsedKey) === 'true';
    } catch {
      return false;
    }
  });

  const isCollapsed = controlledCollapsed ?? internalCollapsed;

  const setCollapsed = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      const resolved = typeof next === 'function' ? next(isCollapsed) : next;
      if (controlledCollapsed === undefined) {
        setInternalCollapsed(resolved);
      }
      onCollapsedChange?.(resolved);
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(collapsedKey, String(resolved));
        } catch {
          // ignore
        }
      }
    },
    [collapsedKey, controlledCollapsed, isCollapsed, onCollapsedChange]
  );

  const [rawCustomSidebarWidth, setRawCustomSidebarWidth] = useState<number | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const saved = window.localStorage.getItem(widthKey);
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed >= 140 && parsed <= 420) return parsed;
      }
    } catch {
      // ignore
    }
    return null;
  });

  const customSidebarWidth = useMemo(() => {
    if (rawCustomSidebarWidth === null) return null;
    return clampSidebarExpandedWidth(
      rawCustomSidebarWidth,
      mergedConfig.minExpandedWidth,
      mergedConfig.maxExpandedWidth
    );
  }, [rawCustomSidebarWidth, mergedConfig.minExpandedWidth, mergedConfig.maxExpandedWidth]);

  const [isDragging, setIsDragging] = useState(false);
  const [dragWidth, setDragWidth] = useState<number | null>(null);
  const [collapsePending, setCollapsePending] = useState(false);
  const [isHandleHovered, setIsHandleHovered] = useState(false);
  const sidebarRef = useRef<HTMLElement>(null);

  const toggleCollapse = useCallback(() => {
    setCollapsed((prev) => !prev);
  }, [setCollapsed]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();

      const startX = e.clientX;
      const startCollapsed = isCollapsed;
      const startWidth =
        sidebarRef.current?.getBoundingClientRect().width ||
        (startCollapsed
          ? mergedConfig.collapsedWidth
          : customSidebarWidth ?? mergedConfig.expandedWidth);
      const isRtl =
        typeof document !== 'undefined' && document.documentElement.dir === 'rtl';

      let hasMoved = false;
      let currentWidth = startWidth;
      let dragDistance = 0;

      setIsDragging(true);
      if (typeof document !== 'undefined') {
        document.body.classList.add('resizing-sidebar');
      }

      const onPointerMove = (moveEvent: PointerEvent) => {
        const rawDelta = moveEvent.clientX - startX;
        dragDistance = normalizeDragDelta(rawDelta, isRtl);

        if (!hasMoved && Math.abs(dragDistance) > 4) {
          hasMoved = true;
        }

        if (hasMoved) {
          const newWidth = startCollapsed
            ? calculateSidebarDragWidth(dragDistance, startWidth, startCollapsed, {
                ...mergedConfig,
                maxExpandedWidth: mergedConfig.expandedWidth,
              })
            : Math.max(
                mergedConfig.collapsedWidth,
                Math.min(mergedConfig.maxExpandedWidth, Math.round(startWidth + dragDistance))
              );

          currentWidth = newWidth;
          setDragWidth(newWidth);

          const pending = shouldCommitSidebarToggle(
            dragDistance,
            newWidth,
            startCollapsed,
            mergedConfig
          );
          setCollapsePending(pending);
        }
      };

      const onPointerUp = () => {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);

        setIsDragging(false);
        setDragWidth(null);
        setCollapsePending(false);
        if (typeof document !== 'undefined') {
          document.body.classList.remove('resizing-sidebar');
        }

        const shouldToggle = shouldToggleSidebarOnPointerUp(
          hasMoved,
          dragDistance,
          currentWidth,
          startCollapsed,
          mergedConfig
        );

        if (shouldToggle) {
          setCollapsed(!startCollapsed);
        } else if (hasMoved && !startCollapsed && currentWidth >= mergedConfig.minExpandedWidth) {
          const finalW = clampSidebarExpandedWidth(
            currentWidth,
            mergedConfig.minExpandedWidth,
            mergedConfig.maxExpandedWidth
          );
          setRawCustomSidebarWidth(finalW);
          try {
            window.localStorage.setItem(widthKey, String(finalW));
          } catch {
            // ignore
          }
        }
      };

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
    },
    [customSidebarWidth, isCollapsed, mergedConfig, setCollapsed, widthKey]
  );

  const handleDoubleClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      toggleCollapse();
    },
    [toggleCollapse]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleCollapse();
      } else if (e.key === 'ArrowLeft' && !isCollapsed) {
        e.preventDefault();
        setCollapsed(true);
      } else if (e.key === 'ArrowRight' && isCollapsed) {
        e.preventDefault();
        setCollapsed(false);
      }
    },
    [isCollapsed, setCollapsed, toggleCollapse]
  );

  useEffect(() => {
    return () => {
      if (typeof document !== 'undefined') {
        document.body.classList.remove('resizing-sidebar');
      }
    };
  }, []);

  const isEffectiveCollapsed = isDragging
    ? dragWidth !== null
      ? dragWidth < mergedConfig.widthExpandThreshold
      : isCollapsed
    : isCollapsed;

  return {
    sidebarRef,
    isCollapsed,
    setCollapsed,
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
  };
}
