import test from 'node:test';
import assert from 'node:assert/strict';
import {
  matchesGlobalShortcutEvent,
  parseGlobalShortcut,
  shouldIgnoreShortcutEvent,
} from './globalShortcuts.ts';

test('parseGlobalShortcut parses modifiers, Mod alias, and special keys', () => {
  assert.deepEqual(parseGlobalShortcut('Mod+Shift+L'), {
    mod: true,
    ctrl: false,
    alt: false,
    shift: true,
    meta: false,
    key: 'L',
  });

  assert.deepEqual(parseGlobalShortcut('Alt+ArrowLeft'), {
    mod: false,
    ctrl: false,
    alt: true,
    shift: false,
    meta: false,
    key: 'ARROWLEFT',
  });

  assert.deepEqual(parseGlobalShortcut('Esc'), {
    mod: false,
    ctrl: false,
    alt: false,
    shift: false,
    meta: false,
    key: 'ESCAPE',
  });

  assert.equal(parseGlobalShortcut(''), null);
  assert.equal(parseGlobalShortcut('Ctrl+Shift'), null);
});

test('matchesGlobalShortcutEvent matches Mod with either Ctrl or Meta and respects Shift/Alt', () => {
  const modShiftL = parseGlobalShortcut('Mod+Shift+L');
  assert.ok(modShiftL);

  assert.equal(
    matchesGlobalShortcutEvent(modShiftL, {
      key: 'L',
      code: 'KeyL',
      ctrlKey: true,
      metaKey: false,
      shiftKey: true,
      altKey: false,
    }),
    true
  );

  assert.equal(
    matchesGlobalShortcutEvent(modShiftL, {
      key: 'l',
      code: 'KeyL',
      ctrlKey: false,
      metaKey: true,
      shiftKey: true,
      altKey: false,
    }),
    true
  );

  assert.equal(
    matchesGlobalShortcutEvent(modShiftL, {
      key: 'l',
      code: 'KeyL',
      ctrlKey: true,
      metaKey: false,
      shiftKey: false,
      altKey: false,
    }),
    false
  );
});

test('shouldIgnoreShortcutEvent guards editable targets unless allowInInputs is true', () => {
  const fakeInput = { tagName: 'INPUT', isContentEditable: false } as unknown as EventTarget;
  const fakeDiv = { tagName: 'DIV', isContentEditable: false } as unknown as EventTarget;

  assert.equal(
    shouldIgnoreShortcutEvent(
      { key: 'k', ctrlKey: true, altKey: false, shiftKey: false, metaKey: false, target: fakeInput },
      false
    ),
    true
  );
  assert.equal(
    shouldIgnoreShortcutEvent(
      { key: 'k', ctrlKey: true, altKey: false, shiftKey: false, metaKey: false, target: fakeInput },
      true
    ),
    false
  );
  assert.equal(
    shouldIgnoreShortcutEvent(
      { key: 'k', ctrlKey: true, altKey: false, shiftKey: false, metaKey: false, target: fakeDiv },
      false
    ),
    false
  );
});
