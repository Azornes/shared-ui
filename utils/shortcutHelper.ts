export const POLISH_DIACRITICS_MAP: Record<string, string> = {
  A: 'ą',
  C: 'ć',
  E: 'ę',
  L: 'ł',
  N: 'ń',
  O: 'ó',
  S: 'ś',
  X: 'ź',
  Z: 'ż',
};

export function getPolishDiacriticConflict(shortcut: string): {
  conflict: boolean;
  char?: string;
  key?: string;
} {
  if (!shortcut) return { conflict: false };
  const parts = shortcut.split('+').map((p) => p.trim());
  const hasControl = parts.some(
    (p) => p.toLowerCase() === 'control' || p.toLowerCase() === 'ctrl'
  );
  const hasAlt = parts.some((p) => p.toLowerCase() === 'alt');

  if (hasControl && hasAlt) {
    const key = parts.find(
      (p) =>
        ![
          'control',
          'ctrl',
          'alt',
          'shift',
          'super',
          'meta',
          'cmd',
          'command',
        ].includes(p.toLowerCase())
    );
    if (key && POLISH_DIACRITICS_MAP[key.toUpperCase()]) {
      return {
        conflict: true,
        char: POLISH_DIACRITICS_MAP[key.toUpperCase()],
        key: key.toUpperCase(),
      };
    }
  }

  return { conflict: false };
}

export function canonicalizeShortcut(raw: string): string {
  if (!raw || !raw.trim()) return '';
  const parts = raw
    .split('+')
    .map((p) => p.trim())
    .filter(Boolean);
  const modifiers: string[] = [];
  let key: string | null = null;

  for (const part of parts) {
    const lower = part.toLowerCase();
    if (lower === 'control' || lower === 'ctrl') {
      if (!modifiers.includes('Control')) modifiers.push('Control');
    } else if (lower === 'alt' || lower === 'option') {
      if (!modifiers.includes('Alt')) modifiers.push('Alt');
    } else if (lower === 'shift') {
      if (!modifiers.includes('Shift')) modifiers.push('Shift');
    } else if (
      ['super', 'meta', 'cmd', 'command', 'win', 'windows'].includes(lower)
    ) {
      if (!modifiers.includes('Super')) modifiers.push('Super');
    } else {
      key = part;
    }
  }

  const order = ['Control', 'Alt', 'Shift', 'Super'];
  modifiers.sort((a, b) => order.indexOf(a) - order.indexOf(b));

  if (!key) return modifiers.join('+');
  return [...modifiers, key].join('+');
}

export function formatShortcutForDisplay(shortcut: string): string[] {
  if (!shortcut || !shortcut.trim()) return [];
  const parts = shortcut
    .split('+')
    .map((p) => p.trim())
    .filter(Boolean);

  return parts.map((part) => {
    const lower = part.toLowerCase();
    switch (lower) {
      case 'control':
      case 'ctrl':
        return 'Ctrl';
      case 'alt':
      case 'option':
        return 'Alt';
      case 'shift':
        return 'Shift';
      case 'super':
      case 'meta':
      case 'cmd':
      case 'command':
      case 'win':
        return 'Win';
      case 'arrowup':
      case 'up':
        return '↑';
      case 'arrowdown':
      case 'down':
        return '↓';
      case 'arrowleft':
      case 'left':
        return '←';
      case 'arrowright':
      case 'right':
        return '→';
      case 'space':
        return 'Space';
      case 'escape':
      case 'esc':
        return 'Esc';
      case 'backspace':
        return 'Backspace';
      case 'delete':
      case 'del':
        return 'Del';
      case 'enter':
      case 'return':
        return 'Enter';
      default:
        return part.length === 1 ? part.toUpperCase() : part;
    }
  });
}

export function isModifierKey(key: string): boolean {
  return ['Control', 'Alt', 'Shift', 'Meta', 'AltGraph', 'OS'].includes(key);
}

export function normalizeKeyFromCode(code: string, key?: string): string | null {
  if (!code && !key) return null;

  if (/^F([1-9]|1[0-9]|2[0-4])$/i.test(code)) {
    return code.toUpperCase();
  }

  if (/^Key[A-Z]$/i.test(code)) {
    return code.slice(3).toUpperCase();
  }

  if (/^Digit[0-9]$/i.test(code)) {
    return code.slice(5);
  }

  if (/^Numpad[0-9]$/i.test(code)) {
    return code;
  }

  switch (code) {
    case 'Space':
      return 'Space';
    case 'Enter':
      return 'Enter';
    case 'Tab':
      return 'Tab';
    case 'Escape':
      return 'Escape';
    case 'Backspace':
      return 'Backspace';
    case 'Delete':
      return 'Delete';
    case 'Insert':
      return 'Insert';
    case 'Home':
      return 'Home';
    case 'End':
      return 'End';
    case 'PageUp':
      return 'PageUp';
    case 'PageDown':
      return 'PageDown';
    case 'ArrowUp':
      return 'ArrowUp';
    case 'ArrowDown':
      return 'ArrowDown';
    case 'ArrowLeft':
      return 'ArrowLeft';
    case 'ArrowRight':
      return 'ArrowRight';
    case 'Minus':
      return 'Minus';
    case 'Equal':
      return 'Equal';
    case 'BracketLeft':
      return 'BracketLeft';
    case 'BracketRight':
      return 'BracketRight';
    case 'Backslash':
      return 'Backslash';
    case 'Semicolon':
      return 'Semicolon';
    case 'Quote':
      return 'Quote';
    case 'Backquote':
      return 'Backquote';
    case 'Comma':
      return 'Comma';
    case 'Period':
      return 'Period';
    case 'Slash':
      return 'Slash';
    default:
      break;
  }

  if (key && key.length === 1 && /^[a-zA-Z0-9]$/.test(key)) {
    return key.toUpperCase();
  }

  return null;
}

export interface ShortcutRecordResult {
  isModifierOnly: boolean;
  shortcut: string | null;
  modifiers: string[];
  keyName: string | null;
  isFunctionKey: boolean;
  hasConflict: boolean;
  conflictChar?: string;
  error?: string;
}

export function recordShortcutFromEvent(e: {
  key: string;
  code: string;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  metaKey: boolean;
}): ShortcutRecordResult {
  const modifiers: string[] = [];
  if (e.ctrlKey) modifiers.push('Control');
  if (e.altKey) modifiers.push('Alt');
  if (e.shiftKey) modifiers.push('Shift');
  if (e.metaKey) modifiers.push('Super');

  if (isModifierKey(e.key)) {
    return {
      isModifierOnly: true,
      shortcut: null,
      modifiers,
      keyName: null,
      isFunctionKey: false,
      hasConflict: false,
    };
  }

  const keyName = normalizeKeyFromCode(e.code, e.key);
  if (!keyName) {
    return {
      isModifierOnly: false,
      shortcut: null,
      modifiers,
      keyName: null,
      isFunctionKey: false,
      hasConflict: false,
      error: 'Nierozpoznany klawisz',
    };
  }

  const isFunctionKey = /^F([1-9]|1[0-9]|2[0-4])$/i.test(keyName);

  if (!isFunctionKey && modifiers.length === 0) {
    return {
      isModifierOnly: false,
      shortcut: null,
      modifiers,
      keyName,
      isFunctionKey: false,
      hasConflict: false,
      error: 'Wymagany klawisz modyfikatora (Ctrl, Alt, Shift lub Win)',
    };
  }

  const shortcut = [...modifiers, keyName].join('+');
  const conflict = getPolishDiacriticConflict(shortcut);

  return {
    isModifierOnly: false,
    shortcut,
    modifiers,
    keyName,
    isFunctionKey,
    hasConflict: conflict.conflict,
    conflictChar: conflict.char,
  };
}

export interface HotkeyBindingLike {
  id: string;
  shortcut?: string | null;
}

/**
 * Finds duplicate shortcut assignments across a list of bindings.
 * Returns a map from binding id to the list of other binding ids sharing the same canonical shortcut.
 */
export function findDuplicateShortcuts(
  bindings: readonly HotkeyBindingLike[]
): Record<string, string[]> {
  const byCanonical = new Map<string, string[]>();

  for (const binding of bindings) {
    const raw = binding.shortcut?.trim();
    if (!raw) continue;
    const normalized = canonicalizeShortcut(raw).toLowerCase();
    if (!normalized) continue;
    const list = byCanonical.get(normalized);
    if (list) {
      list.push(binding.id);
    } else {
      byCanonical.set(normalized, [binding.id]);
    }
  }

  const conflicts: Record<string, string[]> = {};
  for (const ids of byCanonical.values()) {
    if (ids.length < 2) continue;
    for (const id of ids) {
      conflicts[id] = ids.filter((other) => other !== id);
    }
  }

  return conflicts;
}

