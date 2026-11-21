export interface VirtualListRangeInput {
  itemCount: number;
  itemHeight: number;
  viewportHeight: number;
  scrollTop: number;
  overscan?: number;
}

export interface VirtualListRange {
  startIndex: number;
  endIndex: number;
  offsetTop: number;
  totalHeight: number;
  visibleCount: number;
}

/**
 * Computes the virtualized window slice for a fixed-row-height scrollable container.
 */
export function calculateVirtualRange({
  itemCount,
  itemHeight,
  viewportHeight,
  scrollTop,
  overscan = 4,
}: VirtualListRangeInput): VirtualListRange {
  if (itemCount <= 0 || itemHeight <= 0) {
    return {
      startIndex: 0,
      endIndex: -1,
      offsetTop: 0,
      totalHeight: 0,
      visibleCount: 0,
    };
  }

  const safeScrollTop = Math.max(0, scrollTop);
  const safeViewport = Math.max(itemHeight, viewportHeight);
  const safeOverscan = Math.max(0, overscan);

  const rawStart = Math.floor(safeScrollTop / itemHeight);
  const visibleRows = Math.ceil(safeViewport / itemHeight);
  const startIndex = Math.max(0, rawStart - safeOverscan);
  const endIndex = Math.min(itemCount - 1, rawStart + visibleRows + safeOverscan);

  return {
    startIndex,
    endIndex,
    offsetTop: startIndex * itemHeight,
    totalHeight: itemCount * itemHeight,
    visibleCount: Math.max(0, endIndex - startIndex + 1),
  };
}
