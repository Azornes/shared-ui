import { useState, useEffect, useMemo, useCallback, useRef, type RefObject } from 'react';
import { calculateVirtualRange, type VirtualListRange } from '../utils/virtualListMath.ts';

export interface UseVirtualListOptions {
  containerRef: RefObject<HTMLElement | null>;
  itemCount: number;
  itemHeight: number;
  overscan?: number;
  /** Only activate virtualization when itemCount >= threshold (default: 40) */
  threshold?: number;
}

export interface UseVirtualListResult extends VirtualListRange {
  isVirtualized: boolean;
  onScroll: () => void;
}

export function useVirtualList({
  containerRef,
  itemCount,
  itemHeight,
  overscan = 5,
  threshold = 40,
}: UseVirtualListOptions): UseVirtualListResult {
  const isVirtualized = itemCount >= threshold;
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(600);
  const rafIdRef = useRef<number | null>(null);

  const onScroll = useCallback(() => {
    if (!isVirtualized) return;
    if (rafIdRef.current !== null) return;
    rafIdRef.current = window.requestAnimationFrame(() => {
      rafIdRef.current = null;
      const el = containerRef.current;
      if (!el) return;
      const nextTop = el.scrollTop;
      setScrollTop((prev) => (prev === nextTop ? prev : nextTop));
    });
  }, [containerRef, isVirtualized]);

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !isVirtualized) return;

    const updateHeight = () => {
      const h = el.clientHeight;
      if (h > 0) setViewportHeight((prev) => (prev === h ? prev : h));
    };

    updateHeight();
    const initialTop = el.scrollTop;
    setScrollTop((prev) => (prev === initialTop ? prev : initialTop));

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateHeight);
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateHeight);
    return () => window.removeEventListener('resize', updateHeight);
  }, [containerRef, isVirtualized]);

  const range = useMemo(() => {
    if (!isVirtualized) {
      return {
        startIndex: 0,
        endIndex: itemCount - 1,
        offsetTop: 0,
        totalHeight: itemCount * itemHeight,
        visibleCount: itemCount,
      };
    }
    return calculateVirtualRange({
      itemCount,
      itemHeight,
      viewportHeight,
      scrollTop,
      overscan,
    });
  }, [isVirtualized, itemCount, itemHeight, viewportHeight, scrollTop, overscan]);

  return {
    ...range,
    isVirtualized,
    onScroll,
  };
}
