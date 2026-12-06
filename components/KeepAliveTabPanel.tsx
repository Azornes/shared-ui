import React, { Suspense } from 'react';

export interface KeepAliveTabPanelProps {
  /** Whether the tab has been visited and should remain mounted in the DOM */
  mounted: boolean;
  /** Whether the tab is currently active and visible */
  active: boolean;
  /** Optional className applied to the panel wrapper */
  className?: string;
  /** CSS class appended while inactive (default: 'hidden') */
  inactiveClassName?: string;
  /** Wrap children in an independent per-tab Suspense boundary (default: true) */
  useSuspense?: boolean;
  /** Fallback node shown while a lazy child inside this tab resolves */
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Lightweight keep-alive tab panel designed to pair with `useLazyTabCache`.
 * Keeps visited tabs mounted (toggling visibility with `display: none`) and
 * isolates lazy-loaded views in independent `<Suspense>` boundaries so loading
 * one tab never blanks out already-loaded sibling tabs.
 */
export const KeepAliveTabPanel: React.FC<KeepAliveTabPanelProps> = ({
  mounted,
  active,
  className,
  inactiveClassName = 'hidden',
  useSuspense = true,
  fallback = null,
  children,
}) => {
  if (!mounted) return null;

  const resolvedClassName = active
    ? className
    : className
      ? `${className} ${inactiveClassName}`
      : inactiveClassName;

  return (
    <div
      className={resolvedClassName}
      style={{ display: active ? undefined : 'none' }}
    >
      {useSuspense ? <Suspense fallback={fallback}>{children}</Suspense> : children}
    </div>
  );
};
