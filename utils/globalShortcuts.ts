import { isEditableTarget } from './tabHistory.ts';
import { normalizeKeyFromCode } from './shortcutHelper.ts';

export interface ParsedGlobalShortcut {
  /** Matches Ctrl on Windows/Linux or Meta/Cmd on macOS (or either) */
  mod: boolean;
  ctrl: boolean;
  alt: boolean;
  shift: boolean;
  meta: boolean;
  /** Uppercase normalized key token (e.g. 'K', 'L', 'S', 'ARROWLEFT', 'ESCAPE', 'F2') */
  key: string;
}

export interface KeyboardEventLike {
  key: string;
  code?: string;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  metaKey: boolean;
  target?: EventTarget | null;
  defaultPrevented?: boolean;
}

export interface GlobalShortcutDefinition {
  /** Shortcut combo string such as "Mod+K", "Mod+Shift+L", "Alt+ArrowLeft", "Escape" */
  combo: string;
  /** Callback invoked when the shortcut matches */
  handler: (event: KeyboardEvent) => void;
  /** Whether to trigger even while focused inside input/textarea/select/contentEditable (default: false) */
  allowInInputs?: boolean;
  /** Whether to call event.preventDefault() on match (default: true) */
  preventDefault?: boolean;
  /** Conditionally enable/disable this binding (default: true) */
  enabled?: boolean;
}

function normalizeTargetKeyToken(raw: string): string {
  const lower = raw.trim().toLowerCase();
  switch (lower) {
    case 'esc':
    case 'escape':
      return 'ESCAPE';
    case 'enter':
    case 'return':
      return 'ENTER';
    case 'space':
    case 'spacebar':
      return 'SPACE';
    case 'left':
    case 'arrowleft':
      return 'ARROWLEFT';
    case 'right':
    case 'arrowright':
      return 'ARROWRIGHT';
    case 'up':
    case 'arrowup':
      return 'ARROWUP';
    case 'down':
    case 'arrowdown':
      return 'ARROWDOWN';
    case 'del':
    case 'delete':
      return 'DELETE';
    case 'backspace':
      return 'BACKSPACE';
    case 'tab':
      return 'TAB';
    default:
      return raw.trim().toUpperCase();
  }
}

export function parseGlobalShortcut(combo: string): ParsedGlobalShortcut | null {
  if (!combo || !combo.trim()) return null;
  const parts = combo
    .split('+')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return null;

  const parsed: ParsedGlobalShortcut = {
    mod: false,
    ctrl: false,
    alt: false,
    shift: false,
    meta: false,
    key: '',
  };

  for (const part of parts) {
    const lower = part.toLowerCase();
    if (lower === 'mod' || lower === 'cmdorctrl' || lower === 'ctrlormeta') {
      parsed.mod = true;
    } else if (lower === 'ctrl' || lower === 'control') {
      parsed.ctrl = true;
    } else if (lower === 'alt' || lower === 'option') {
      parsed.alt = true;
    } else if (lower === 'shift') {
      parsed.shift = true;
    } else if (lower === 'meta' || lower === 'cmd' || lower === 'command' || lower === 'super' || lower === 'win') {
      parsed.meta = true;
    } else {
      parsed.key = normalizeTargetKeyToken(part);
    }
  }

  return parsed.key ? parsed : null;
}

function extractEventKeyToken(e: KeyboardEventLike): string {
  if (e.code) {
    const fromCode = normalizeKeyFromCode(e.code, e.key);
    if (fromCode) return normalizeTargetKeyToken(fromCode);
  }
  return normalizeTargetKeyToken(e.key || '');
}

export function matchesGlobalShortcutEvent(
  parsed: ParsedGlobalShortcut,
  e: KeyboardEventLike
): boolean {
  if (parsed.mod) {
    if (!(e.ctrlKey || e.metaKey)) return false;
  } else {
    if (e.ctrlKey !== parsed.ctrl) return false;
    if (e.metaKey !== parsed.meta) return false;
  }

  if (e.altKey !== parsed.alt) return false;
  if (e.shiftKey !== parsed.shift) return false;

  const eventKey = extractEventKeyToken(e);
  return eventKey === parsed.key;
}

export function shouldIgnoreShortcutEvent(
  e: KeyboardEventLike,
  allowInInputs = false
): boolean {
  if (allowInInputs) return false;
  return isEditableTarget(e.target ?? null);
}
