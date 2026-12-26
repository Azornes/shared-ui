import React, { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { resolveLazyTooltip } from '../utils/lazyTooltip.ts';

interface ActiveTooltipState {
  text: string;
  trigger: HTMLElement;
  positionPreference?: 'above' | 'below';
}

const HOVER_DELAY: number = 450; // Comfortable standard delay before tooltip appears (avoids popping up on quick mouse sweeps)
const WARM_DELAY: number = 150; // Subtle buffer when moving between adjacent tooltipped items
const WARM_TIMEOUT: number = 250; // Grace period before resetting to HOVER_DELAY

const ALLOWED_TOOLTIP_TAGS = new Set([
  'div',
  'span',
  'b',
  'strong',
  'em',
  'i',
  'code',
  'small',
  'p',
  'br',
  'hr',
  'ul',
  'li',
]);

const DROP_TOOLTIP_TAGS = new Set(['script', 'style', 'iframe', 'object', 'embed', 'svg', 'math']);

function renderSafeTooltipNodes(nodes: ArrayLike<ChildNode>, keyPrefix: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  for (let i = 0; i < nodes.length; i += 1) {
    const node = nodes[i];
    if (node.nodeType === Node.TEXT_NODE) {
      if (node.textContent) out.push(node.textContent);
      continue;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) continue;
    const el = node as Element;
    const tag = el.tagName.toLowerCase();
    if (DROP_TOOLTIP_TAGS.has(tag)) continue;

    const key = `${keyPrefix}-${i}`;
    if (!ALLOWED_TOOLTIP_TAGS.has(tag)) {
      out.push(...renderSafeTooltipNodes(el.childNodes, key));
      continue;
    }
    const className = el.getAttribute('class') || undefined;
    const props = className ? { key, className } : { key };
    if (tag === 'br' || tag === 'hr') {
      out.push(React.createElement(tag, props));
    } else {
      out.push(React.createElement(tag, props, ...renderSafeTooltipNodes(el.childNodes, key)));
    }
  }
  return out;
}

function renderSafeTooltipHtml(html: string): React.ReactNode {
  if (typeof DOMParser === 'undefined') return html;
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  return renderSafeTooltipNodes(parsed.body.childNodes, 'tt');
}

export const GlobalTooltip: React.FC = () => {
  const [activeTooltip, setActiveTooltip] = useState<ActiveTooltipState | null>(null);
  const activeTooltipRef = useRef<ActiveTooltipState | null>(null);

  const bubbleRef = useRef<HTMLDivElement>(null);
  const arrowRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const warmTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number | null>(null);
  const isWarmRef = useRef<boolean>(false);
  const currentTriggerRef = useRef<HTMLElement | null>(null);
  const pendingTriggerRef = useRef<HTMLElement | null>(null);
  const mousePosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const isScrollingRef = useRef<boolean>(false);
  const scrollDebounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Helper to extract text and strip title attribute to suppress native OS/browser tooltips
  const sanitizeAndExtractText = (el: HTMLElement): string => {
    const lazyText = resolveLazyTooltip(el);
    if (lazyText !== null) {
      return lazyText;
    }
    if (el.hasAttribute('title')) {
      const rawTitle = el.getAttribute('title');
      if (rawTitle && rawTitle.trim()) {
        el.setAttribute('data-tooltip', rawTitle);
      }
      el.removeAttribute('title');
    }
    return el.getAttribute('data-tooltip')?.trim() || '';
  };

  const updatePositionAt = useCallback((mouseX: number, mouseY: number) => {
    if (!bubbleRef.current) return;
    const bubble = bubbleRef.current;

    const bubbleWidth = bubble.offsetWidth || 180;
    const bubbleHeight = bubble.offsetHeight || 34;

    const spaceAbove = mouseY;
    const spaceBelow = window.innerHeight - mouseY;

    const posPref = activeTooltipRef.current?.positionPreference;
    let placeBelow = false;

    if (posPref === 'below') {
      placeBelow = true;
    } else if (posPref === 'above') {
      placeBelow = false;
    } else {
      // Auto: prefer above, flip below if not enough room above (less than height + 18px)
      placeBelow = spaceAbove < bubbleHeight + 18 && spaceBelow > spaceAbove;
    }

    let top = placeBelow ? mouseY + 24 : mouseY - bubbleHeight - 12;

    // Clamp vertically within viewport
    if (placeBelow) {
      top = Math.min(top, window.innerHeight - bubbleHeight - 8);
    } else {
      top = Math.max(8, top);
    }

    // Center horizontally on mouse cursor
    const left = mouseX - bubbleWidth / 2;

    // Clamp horizontally to stay inside viewport with 8px margin
    const minLeft = 8;
    const maxLeft = Math.max(8, window.innerWidth - bubbleWidth - 8);
    const clampedLeft = Math.max(minLeft, Math.min(left, maxLeft));

    // Arrow relative to bubble (keep inside rounded corners)
    const arrowX = Math.max(12, Math.min(bubbleWidth - 12, mouseX - clampedLeft));

    bubble.style.top = `${top}px`;
    bubble.style.left = `${clampedLeft}px`;

    if (arrowRef.current) {
      arrowRef.current.style.left = `${arrowX}px`;
    }

    if (placeBelow) {
      bubble.classList.add('place-below');
      bubble.classList.remove('place-above');
    } else {
      bubble.classList.add('place-above');
      bubble.classList.remove('place-below');
    }
  }, []);

  const hideTooltip = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    pendingTriggerRef.current = null;
    currentTriggerRef.current = null;
    setActiveTooltip(null);

    // Maintain warm period so moving to adjacent button is quick
    if (warmTimerRef.current) {
      clearTimeout(warmTimerRef.current);
    }
    warmTimerRef.current = setTimeout(() => {
      isWarmRef.current = false;
    }, WARM_TIMEOUT);
  }, []);

  const showTooltip = useCallback((trigger: HTMLElement, text: string) => {
    if (
      document.body.classList.contains('resizing-row-limit') ||
      document.body.classList.contains('resizing-sidebar') ||
      trigger.hasAttribute('data-no-tooltip')
    ) {
      return;
    }
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (warmTimerRef.current) {
      clearTimeout(warmTimerRef.current);
      warmTimerRef.current = null;
    }

    pendingTriggerRef.current = trigger;
    const posPref = (trigger.getAttribute('data-tooltip-position') as 'above' | 'below') || undefined;
    const delay = isWarmRef.current ? WARM_DELAY : HOVER_DELAY;

    const activate = () => {
      if (pendingTriggerRef.current !== trigger || !document.contains(trigger)) {
        return;
      }
      isWarmRef.current = true;
      currentTriggerRef.current = trigger;
      pendingTriggerRef.current = null;
      setActiveTooltip({
        text,
        trigger,
        positionPreference: posPref,
      });
    };

    if (delay <= 0) {
      activate();
    } else {
      timerRef.current = setTimeout(activate, delay);
    }
  }, []);

  // Synchronous layout calculation when activeTooltip mounts/changes
  useLayoutEffect(() => {
    activeTooltipRef.current = activeTooltip;
    if (activeTooltip && bubbleRef.current) {
      updatePositionAt(mousePosRef.current.x, mousePosRef.current.y);
      bubbleRef.current.style.opacity = '1';
    }
  }, [activeTooltip, updatePositionAt]);

  // Global event delegation and MutationObserver
  useEffect(() => {
    // 1. Initial scan: convert any initial title attributes to data-tooltip
    const initialTitled = document.querySelectorAll<HTMLElement>('[title]');
    initialTitled.forEach(el => {
      sanitizeAndExtractText(el);
    });

    // 2. MutationObserver: continuously catch and suppress new title attributes
    const observer = new MutationObserver(mutations => {
      for (const m of mutations) {
        if (m.type === 'attributes' && m.attributeName === 'title') {
          const el = m.target as HTMLElement;
          if (el.hasAttribute && el.hasAttribute('title')) {
            const text = sanitizeAndExtractText(el);
            if (currentTriggerRef.current === el) {
              if (text) {
                setActiveTooltip(prev => (prev ? { ...prev, text } : null));
              } else {
                hideTooltip();
              }
            }
          }
        } else if (m.type === 'childList') {
          m.addedNodes.forEach(node => {
            if (node instanceof HTMLElement) {
              if (node.hasAttribute('title')) {
                sanitizeAndExtractText(node);
              }
              const titledChildren = node.querySelectorAll?.<HTMLElement>('[title]');
              titledChildren?.forEach(child => sanitizeAndExtractText(child));
            }
          });
        }
      }
    });

    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ['title', 'data-tooltip'],
      subtree: true,
      childList: true,
    });

    const isSuppressed = () =>
      isScrollingRef.current ||
      document.body.classList.contains('resizing-row-limit') ||
      document.body.classList.contains('resizing-sidebar');

    const handlePointerMove = (e: PointerEvent) => {
      mousePosRef.current = { x: e.clientX, y: e.clientY };
      if (isSuppressed()) {
        hideTooltip();
        return;
      }

      // If tooltip is active and mouse is inside the current trigger element, follow cursor smoothly via RAF
      if (currentTriggerRef.current && bubbleRef.current) {
        if (rafRef.current) return;
        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = null;
          updatePositionAt(mousePosRef.current.x, mousePosRef.current.y);
        });
      }
    };

    const handlePointerOver = (e: PointerEvent) => {
      if (isSuppressed()) return;

      const target = e.target as Element | null;
      if (!target) return;

      mousePosRef.current = { x: e.clientX, y: e.clientY };

      const trigger = target.closest('[data-tooltip], [data-tooltip-lazy], [title]') as HTMLElement | null;
      if (!trigger || trigger.hasAttribute('data-no-tooltip')) {
        if (currentTriggerRef.current && !currentTriggerRef.current.contains(target)) {
          hideTooltip();
        }
        return;
      }

      const text = sanitizeAndExtractText(trigger);
      if (!text) {
        if (currentTriggerRef.current === trigger) {
          hideTooltip();
        }
        return;
      }

      if (currentTriggerRef.current === trigger || pendingTriggerRef.current === trigger) {
        return;
      }

      showTooltip(trigger, text);
    };

    const handlePointerOut = (e: PointerEvent) => {
      const activeOrPending = currentTriggerRef.current || pendingTriggerRef.current;
      if (!activeOrPending) return;

      const related = e.relatedTarget as Node | null;
      if (related && activeOrPending.contains(related)) {
        return;
      }
      hideTooltip();
    };

    const handlePointerDown = () => {
      hideTooltip();
    };

    const handleScroll = () => {
      hideTooltip();
      isScrollingRef.current = true;
      if (scrollDebounceTimerRef.current) {
        clearTimeout(scrollDebounceTimerRef.current);
      }
      scrollDebounceTimerRef.current = setTimeout(() => {
        isScrollingRef.current = false;
      }, 150);
    };

    const handleResize = () => {
      if (activeTooltipRef.current) {
        updatePositionAt(mousePosRef.current.x, mousePosRef.current.y);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        hideTooltip();
      }
    };

    const handleFocusIn = (e: FocusEvent) => {
      const target = e.target as Element | null;
      if (!target) return;
      const trigger = target.closest('[data-tooltip], [data-tooltip-lazy], [title]') as HTMLElement | null;
      if (!trigger || trigger.hasAttribute('data-no-tooltip')) return;

      const text = sanitizeAndExtractText(trigger);
      if (text) {
        const rect = trigger.getBoundingClientRect();
        mousePosRef.current = {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        };
        showTooltip(trigger, text);
      }
    };

    const handleFocusOut = () => {
      hideTooltip();
    };

    document.addEventListener('pointermove', handlePointerMove, true);
    document.addEventListener('pointerover', handlePointerOver, true);
    document.addEventListener('pointerout', handlePointerOut, true);
    document.addEventListener('pointerdown', handlePointerDown, true);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleResize);
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('focusin', handleFocusIn, true);
    document.addEventListener('focusout', handleFocusOut, true);

    return () => {
      observer.disconnect();
      document.removeEventListener('pointermove', handlePointerMove, true);
      document.removeEventListener('pointerover', handlePointerOver, true);
      document.removeEventListener('pointerout', handlePointerOut, true);
      document.removeEventListener('pointerdown', handlePointerDown, true);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('focusin', handleFocusIn, true);
      document.removeEventListener('focusout', handleFocusOut, true);
      if (scrollDebounceTimerRef.current) clearTimeout(scrollDebounceTimerRef.current);
      if (timerRef.current) clearTimeout(timerRef.current);
      if (warmTimerRef.current) clearTimeout(warmTimerRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [hideTooltip, showTooltip, updatePositionAt]);

  if (!activeTooltip || typeof document === 'undefined') {
    return null;
  }

  const isHtml = /<(div|span|b|strong|p|br|hr|ul|li)\b[^>]*>/i.test(activeTooltip.text);

  return createPortal(
    <div
      ref={bubbleRef}
      className={`help-tooltip-portal app-global-tooltip place-above ${isHtml ? 'has-rich-content' : ''}`}
      style={{
        top: '-9999px',
        left: '-9999px',
        opacity: 0,
      }}
      role="tooltip"
    >
      {isHtml ? (
        <div className="help-tooltip-portal-content is-rich-html">
          {renderSafeTooltipHtml(activeTooltip.text)}
        </div>
      ) : (
        <div className="help-tooltip-portal-content">{activeTooltip.text}</div>
      )}
      <div
        ref={arrowRef}
        className="help-tooltip-portal-arrow"
      />
    </div>,
    document.body
  );
};

export const Tooltip: React.FC<{
  text: string;
  position?: 'above' | 'below';
  children: React.ReactElement;
}> = ({ text, position, children }) => {
  return React.cloneElement(children, {
    'data-tooltip': text,
    ...(position ? { 'data-tooltip-position': position } : {}),
  } as React.HTMLAttributes<HTMLElement>);
};
