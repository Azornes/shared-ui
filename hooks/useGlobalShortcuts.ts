import { useEffect, useRef } from 'react';
import {
  matchesGlobalShortcutEvent,
  parseGlobalShortcut,
  shouldIgnoreShortcutEvent,
  type GlobalShortcutDefinition,
} from '../utils/globalShortcuts.ts';

export interface UseGlobalShortcutsOptions {
  /** Globally enable or disable all shortcut listeners (default: true) */
  enabled?: boolean;
}

/**
 * Registers declarative window-level keyboard shortcuts with built-in
 * Mod (Ctrl/Cmd) support and automatic editable-input protection.
 */
export function useGlobalShortcuts(
  shortcuts: readonly GlobalShortcutDefinition[],
  options: UseGlobalShortcutsOptions = {}
): void {
  const { enabled = true } = options;
  const shortcutsRef = useRef(shortcuts);

  useEffect(() => {
    shortcutsRef.current = shortcuts;
  }, [shortcuts]);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const activeList = shortcutsRef.current;
      for (const def of activeList) {
        if (def.enabled === false) continue;
        if (shouldIgnoreShortcutEvent(event, def.allowInInputs)) continue;
        const parsed = parseGlobalShortcut(def.combo);
        if (!parsed) continue;
        if (matchesGlobalShortcutEvent(parsed, event)) {
          if (def.preventDefault !== false) {
            event.preventDefault();
          }
          def.handler(event);
          return;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled]);
}
