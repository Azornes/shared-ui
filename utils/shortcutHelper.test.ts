import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canonicalizeShortcut,
  findDuplicateShortcuts,
  formatShortcutForDisplay,
  getPolishDiacriticConflict,
  isModifierKey,
  normalizeKeyFromCode,
  recordShortcutFromEvent,
} from './shortcutHelper.ts';

test('getPolishDiacriticConflict detects AltGr conflict characters', () => {
  assert.deepEqual(getPolishDiacriticConflict('Control+Alt+S'), {
    conflict: true,
    char: 'ś',
    key: 'S',
  });
  assert.deepEqual(getPolishDiacriticConflict('Ctrl+Alt+X'), {
    conflict: true,
    char: 'ź',
    key: 'X',
  });
  assert.deepEqual(getPolishDiacriticConflict('Control+Alt+Q'), {
    conflict: false,
  });
});

test('canonicalizeShortcut and formatShortcutForDisplay normalize shortcuts', () => {
  assert.equal(canonicalizeShortcut('Alt+Control+Q'), 'Control+Alt+Q');
  assert.equal(canonicalizeShortcut('ctrl+shift+alt+T'), 'Control+Alt+Shift+T');
  assert.equal(canonicalizeShortcut('win+alt+Control+D'), 'Control+Alt+Super+D');
  assert.deepEqual(formatShortcutForDisplay('Control+Alt+Q'), ['Ctrl', 'Alt', 'Q']);
  assert.deepEqual(formatShortcutForDisplay('Super+Shift+ArrowUp'), ['Win', 'Shift', '↑']);
  assert.deepEqual(formatShortcutForDisplay(''), []);
});

test('isModifierKey and normalizeKeyFromCode classify keys cleanly', () => {
  assert.equal(isModifierKey('Control'), true);
  assert.equal(isModifierKey('AltGraph'), true);
  assert.equal(isModifierKey('KeyQ'), false);
  assert.equal(normalizeKeyFromCode('KeyQ'), 'Q');
  assert.equal(normalizeKeyFromCode('Digit1'), '1');
  assert.equal(normalizeKeyFromCode('F12'), 'F12');
});

test('recordShortcutFromEvent handles modifiers, conflicts, function keys, and plain keys', () => {
  const modOnly = recordShortcutFromEvent({
    key: 'Control',
    code: 'ControlLeft',
    ctrlKey: true,
    altKey: false,
    shiftKey: false,
    metaKey: false,
  });
  assert.equal(modOnly.isModifierOnly, true);
  assert.equal(modOnly.shortcut, null);

  const valid = recordShortcutFromEvent({
    key: 'q',
    code: 'KeyQ',
    ctrlKey: true,
    altKey: true,
    shiftKey: false,
    metaKey: false,
  });
  assert.equal(valid.shortcut, 'Control+Alt+Q');
  assert.equal(valid.hasConflict, false);

  const conflict = recordShortcutFromEvent({
    key: 's',
    code: 'KeyS',
    ctrlKey: true,
    altKey: true,
    shiftKey: false,
    metaKey: false,
  });
  assert.equal(conflict.hasConflict, true);
  assert.equal(conflict.conflictChar, 'ś');

  const fnKey = recordShortcutFromEvent({
    key: 'F8',
    code: 'F8',
    ctrlKey: false,
    altKey: false,
    shiftKey: false,
    metaKey: false,
  });
  assert.equal(fnKey.shortcut, 'F8');
  assert.equal(fnKey.isFunctionKey, true);

  const rejected = recordShortcutFromEvent({
    key: 'a',
    code: 'KeyA',
    ctrlKey: false,
    altKey: false,
    shiftKey: false,
    metaKey: false,
  });
  assert.equal(rejected.shortcut, null);
  assert.ok(rejected.error);
});

test('findDuplicateShortcuts detects canonicalized collisions and ignores blanks', () => {
  const clean = findDuplicateShortcuts([
    { id: 'ocr', shortcut: 'Control+Alt+Q' },
    { id: 'sel', shortcut: 'Control+Alt+T' },
    { id: 'empty1', shortcut: '' },
    { id: 'empty2', shortcut: '   ' },
  ]);
  assert.deepEqual(clean, {});

  const colliding = findDuplicateShortcuts([
    { id: 'ocr', shortcut: 'Alt+Ctrl+q' },
    { id: 'sel', shortcut: 'Control+Alt+Q' },
    { id: 'rep', shortcut: 'Control+Alt+R' },
  ]);
  assert.deepEqual(colliding, {
    ocr: ['sel'],
    sel: ['ocr'],
  });
});
