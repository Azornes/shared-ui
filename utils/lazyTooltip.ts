const lazyTooltipResolvers = new WeakMap<HTMLElement, () => string>();

/**
 * Registers a lazy tooltip content provider for an element (paired with `data-tooltip-lazy="1"`).
 * Tooltip text / HTML is computed strictly on hover or keyboard focus instead of eagerly on every render.
 */
export function registerLazyTooltip(el: HTMLElement, resolver: () => string): () => void {
  lazyTooltipResolvers.set(el, resolver);
  return () => {
    if (lazyTooltipResolvers.get(el) === resolver) {
      lazyTooltipResolvers.delete(el);
    }
  };
}

/**
 * Resolves a registered lazy tooltip string for the given element, or returns `null` when unregistered.
 */
export function resolveLazyTooltip(el: HTMLElement): string | null {
  const resolver = lazyTooltipResolvers.get(el);
  return resolver ? resolver().trim() : null;
}
