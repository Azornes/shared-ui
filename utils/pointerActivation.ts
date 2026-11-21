export interface PointerActivationEventLike {
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  pointerType?: string;
}

export interface PointerClickGuard {
  /** Record that a navigation key was activated on pointerdown */
  markActivated: (key: string, now?: number) => void;
  /**
   * Returns true when a follow-up mouse/pen `click` event should be ignored
   * because the same key was just activated on `pointerdown`.
   * Keyboard/programmatic clicks (`detail === 0`) are never suppressed.
   */
  shouldIgnoreClick: (key: string, detail?: number, now?: number) => boolean;
  /** Clear any pending dedupe state */
  reset: () => void;
}

/**
 * Returns true when a pointerdown event represents a primary non-modified
 * mouse/pen press suitable for immediate tab/navigation activation.
 * Touch pointers are excluded so vertical scrolling never triggers accidental switches.
 */
export function isPrimaryPointerActivation(event: PointerActivationEventLike): boolean {
  if (event.pointerType === 'touch') return false;
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

/**
 * Deduplicates the browser's synthetic follow-up `click` event after an
 * immediate `pointerdown` activation so callbacks only execute once per press,
 * while preserving keyboard (`Enter`/`Space`, `detail === 0`) and touch clicks.
 */
export function createPointerClickGuard(dedupeWindowMs = 600): PointerClickGuard {
  let lastKey: string | null = null;
  let lastTimestamp = 0;

  return {
    markActivated(key: string, now = Date.now()) {
      lastKey = key;
      lastTimestamp = now;
    },
    shouldIgnoreClick(key: string, detail = 1, now = Date.now()): boolean {
      if (detail === 0) {
        return false;
      }
      if (lastKey === key && now - lastTimestamp <= dedupeWindowMs) {
        lastKey = null;
        lastTimestamp = 0;
        return true;
      }
      return false;
    },
    reset() {
      lastKey = null;
      lastTimestamp = 0;
    },
  };
}
