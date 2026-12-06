import { useState, useRef, useEffect, useCallback } from 'react';

export interface DropdownPopoverCoords {
  top: number;
  right: number;
  openUpwards: boolean;
  maxHeight: number;
}

export interface ComputeDropdownPositionOptions {
  flipThreshold: number;
  offset?: number;
  minRight?: number;
  minHeight?: number;
  maxMenuHeight?: number;
}

export function computeDropdownPopoverPosition(
  rect: Pick<DOMRect, 'top' | 'bottom' | 'right'>,
  viewport: { width: number; height: number },
  options: ComputeDropdownPositionOptions
): DropdownPopoverCoords {
  const {
    flipThreshold,
    offset = 6,
    minRight = 12,
    minHeight = 160,
    maxMenuHeight = 380,
  } = options;

  const spaceBelow = viewport.height - rect.bottom;
  const spaceAbove = rect.top;
  const openUpwards = spaceBelow < flipThreshold && spaceAbove > spaceBelow;
  const availableVertical = openUpwards ? spaceAbove : spaceBelow;

  return {
    top: openUpwards ? rect.top - offset : rect.bottom + offset,
    right: Math.max(minRight, viewport.width - rect.right),
    openUpwards,
    maxHeight: Math.max(minHeight, Math.min(maxMenuHeight, availableVertical - 16)),
  };
}

export function isEventOutsideDropdown(
  target: Node | null,
  container: Pick<Node, 'contains'> | null,
  menu?: Pick<Node, 'contains'> | null
): boolean {
  if (!container) return false;
  if (container.contains(target)) return false;
  if (menu && menu.contains(target)) return false;
  return true;
}

export interface UseDropdownPopoverOptions {
  flipThreshold: number;
  portal?: boolean;
  offset?: number;
  minRight?: number;
  minHeight?: number;
  maxMenuHeight?: number;
  closeOnScrollOrResize?: boolean;
  disabled?: boolean;
  onClose?: () => void;
}

export function useDropdownPopover(options: UseDropdownPopoverOptions) {
  const {
    flipThreshold,
    portal = false,
    offset = 6,
    minRight = 12,
    minHeight = 160,
    maxMenuHeight = 380,
    closeOnScrollOrResize = false,
    disabled = false,
    onClose,
  } = options;

  const [isOpen, setIsOpen] = useState(false);
  const [prevDisabled, setPrevDisabled] = useState(disabled);
  const [openUpwards, setOpenUpwards] = useState(false);
  const [coords, setCoords] = useState<DropdownPopoverCoords | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  if (disabled !== prevDisabled) {
    setPrevDisabled(disabled);
    if (disabled && isOpen) {
      setIsOpen(false);
      onClose?.();
    }
  }

  const updatePosition = useCallback(() => {
    if (!containerRef.current || typeof window === 'undefined') return;
    const rect = containerRef.current.getBoundingClientRect();
    const next = computeDropdownPopoverPosition(
      rect,
      { width: window.innerWidth, height: window.innerHeight },
      { flipThreshold, offset, minRight, minHeight, maxMenuHeight }
    );
    setOpenUpwards(next.openUpwards);
    if (portal) {
      setCoords(next);
    }
  }, [flipThreshold, offset, minRight, minHeight, maxMenuHeight, portal]);

  const close = useCallback(() => {
    setIsOpen(false);
    onCloseRef.current?.();
  }, []);

  const open = useCallback(() => {
    if (disabled) return;
    updatePosition();
    setIsOpen(true);
  }, [disabled, updatePosition]);

  const toggle = useCallback(() => {
    if (disabled) return;
    if (isOpen) {
      close();
    } else {
      open();
    }
  }, [disabled, isOpen, close, open]);

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return;

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (isEventOutsideDropdown(target, containerRef.current, menuRef.current)) {
        close();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        close();
      }
    };

    const handleScrollOrResize = (e: Event) => {
      if (
        menuRef.current &&
        typeof Node !== 'undefined' &&
        e.target instanceof Node &&
        menuRef.current.contains(e.target)
      ) {
        return;
      }
      close();
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    if (closeOnScrollOrResize) {
      window.addEventListener('scroll', handleScrollOrResize, true);
      window.addEventListener('resize', handleScrollOrResize);
    }

    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      if (closeOnScrollOrResize) {
        window.removeEventListener('scroll', handleScrollOrResize, true);
        window.removeEventListener('resize', handleScrollOrResize);
      }
    };
  }, [isOpen, closeOnScrollOrResize, close]);

  return {
    isOpen,
    openUpwards,
    coords,
    containerRef,
    menuRef,
    open,
    close,
    toggle,
    updatePosition,
  };
}
