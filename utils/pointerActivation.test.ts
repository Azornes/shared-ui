import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isPrimaryPointerActivation,
  createPointerClickGuard,
} from './pointerActivation.ts';

test('isPrimaryPointerActivation accepts unmodified primary mouse and pen presses', () => {
  assert.equal(
    isPrimaryPointerActivation({
      button: 0,
      metaKey: false,
      ctrlKey: false,
      shiftKey: false,
      altKey: false,
      pointerType: 'mouse',
    }),
    true
  );
  assert.equal(
    isPrimaryPointerActivation({
      button: 0,
      metaKey: false,
      ctrlKey: false,
      shiftKey: false,
      altKey: false,
      pointerType: 'pen',
    }),
    true
  );
  assert.equal(
    isPrimaryPointerActivation({
      button: 0,
      metaKey: false,
      ctrlKey: false,
      shiftKey: false,
      altKey: false,
    }),
    true
  );
});

test('isPrimaryPointerActivation rejects secondary buttons, modifiers, and touch pointers', () => {
  assert.equal(
    isPrimaryPointerActivation({
      button: 2,
      metaKey: false,
      ctrlKey: false,
      shiftKey: false,
      altKey: false,
      pointerType: 'mouse',
    }),
    false
  );
  assert.equal(
    isPrimaryPointerActivation({
      button: 1,
      metaKey: false,
      ctrlKey: false,
      shiftKey: false,
      altKey: false,
      pointerType: 'mouse',
    }),
    false
  );
  assert.equal(
    isPrimaryPointerActivation({
      button: 0,
      metaKey: false,
      ctrlKey: true,
      shiftKey: false,
      altKey: false,
      pointerType: 'mouse',
    }),
    false
  );
  assert.equal(
    isPrimaryPointerActivation({
      button: 0,
      metaKey: true,
      ctrlKey: false,
      shiftKey: false,
      altKey: false,
      pointerType: 'mouse',
    }),
    false
  );
  assert.equal(
    isPrimaryPointerActivation({
      button: 0,
      metaKey: false,
      ctrlKey: false,
      shiftKey: true,
      altKey: false,
      pointerType: 'mouse',
    }),
    false
  );
  assert.equal(
    isPrimaryPointerActivation({
      button: 0,
      metaKey: false,
      ctrlKey: false,
      shiftKey: false,
      altKey: true,
      pointerType: 'mouse',
    }),
    false
  );
  assert.equal(
    isPrimaryPointerActivation({
      button: 0,
      metaKey: false,
      ctrlKey: false,
      shiftKey: false,
      altKey: false,
      pointerType: 'touch',
    }),
    false
  );
});

test('createPointerClickGuard suppresses only the matching follow-up pointer click', () => {
  const guard = createPointerClickGuard(500);

  // Without prior pointerdown, click is allowed
  assert.equal(guard.shouldIgnoreClick('ocr', 1, 1000), false);

  // After pointerdown on 'ocr', follow-up click within window is suppressed once
  guard.markActivated('ocr', 1000);
  assert.equal(guard.shouldIgnoreClick('ocr', 1, 1080), true);
  // Second click without another pointerdown is NOT suppressed
  assert.equal(guard.shouldIgnoreClick('ocr', 1, 1120), false);

  // Keyboard or programmatic click (detail === 0) is never suppressed
  guard.markActivated('ocr', 2000);
  assert.equal(guard.shouldIgnoreClick('ocr', 0, 2020), false);
  // Original pointerdown token still suppresses the actual mouse click if it arrives
  assert.equal(guard.shouldIgnoreClick('ocr', 1, 2060), true);

  // Different key is not suppressed
  guard.markActivated('ocr', 3000);
  assert.equal(guard.shouldIgnoreClick('settings', 1, 3050), false);

  // Expired window is not suppressed
  guard.markActivated('ocr', 4000);
  assert.equal(guard.shouldIgnoreClick('ocr', 1, 4600), false);

  // Explicit reset clears pending state
  guard.markActivated('ocr', 5000);
  guard.reset();
  assert.equal(guard.shouldIgnoreClick('ocr', 1, 5020), false);
});
