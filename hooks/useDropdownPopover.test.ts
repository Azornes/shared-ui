import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDropdownPopoverPosition,
  isEventOutsideDropdown,
} from './useDropdownPopover.ts';

test('computeDropdownPopoverPosition opens downwards when enough space below', () => {
  const pos = computeDropdownPopoverPosition(
    { top: 100, bottom: 132, right: 600 },
    { width: 1200, height: 900 },
    { flipThreshold: 300, offset: 6, minRight: 12, minHeight: 160, maxMenuHeight: 380 }
  );

  assert.equal(pos.openUpwards, false);
  assert.equal(pos.top, 138);
  assert.equal(pos.right, 600);
  assert.equal(pos.maxHeight, 380);
});

test('computeDropdownPopoverPosition flips upwards when bottom space is tight', () => {
  const pos = computeDropdownPopoverPosition(
    { top: 680, bottom: 712, right: 1195 },
    { width: 1200, height: 800 },
    { flipThreshold: 300, offset: 6, minRight: 12, minHeight: 160, maxMenuHeight: 380 }
  );

  assert.equal(pos.openUpwards, true);
  assert.equal(pos.top, 674);
  assert.equal(pos.right, 12);
  assert.equal(pos.maxHeight, 380);
});

test('isEventOutsideDropdown respects both trigger container and optional portal menu', () => {
  const insideTrigger = {} as Node;
  const insideMenu = {} as Node;
  const outside = {} as Node;

  const container = { contains: (n: Node | null) => n === insideTrigger };
  const menu = { contains: (n: Node | null) => n === insideMenu };

  assert.equal(isEventOutsideDropdown(insideTrigger, container, menu), false);
  assert.equal(isEventOutsideDropdown(insideMenu, container, menu), false);
  assert.equal(isEventOutsideDropdown(outside, container, menu), true);
  assert.equal(isEventOutsideDropdown(outside, container, null), true);
  assert.equal(isEventOutsideDropdown(outside, null, menu), false);
});
