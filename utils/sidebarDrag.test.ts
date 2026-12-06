import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateSidebarDragWidth,
  clampSidebarExpandedWidth,
  computeSmartSidebarBounds,
  shouldCommitSidebarToggle,
  shouldToggleSidebarOnPointerUp,
  normalizeDragDelta,
} from './sidebarDrag.ts';

test('computeSmartSidebarBounds keeps compact default and caps maxWidth from measured content', () => {
  const shortLabels = computeSmartSidebarBounds({ contentWidth: 184 });
  assert.equal(shortLabels.optimalWidth, 184);
  assert.equal(shortLabels.maxWidth, 208);
  assert.equal(shortLabels.minWidth, 164);

  const longBadgeLabels = computeSmartSidebarBounds({ contentWidth: 228 });
  assert.equal(longBadgeLabels.optimalWidth, 228);
  assert.equal(longBadgeLabels.maxWidth, 252);

  const oversizedContent = computeSmartSidebarBounds({ contentWidth: 460 });
  assert.equal(oversizedContent.optimalWidth, 320);
  assert.equal(oversizedContent.maxWidth, 320);
});

test('computeSmartSidebarBounds respects explicit defaultWidth before and after measurement', () => {
  const preMeasure = computeSmartSidebarBounds({
    contentWidth: null,
    defaultWidth: 232,
  });
  assert.equal(preMeasure.optimalWidth, 232);
  assert.equal(preMeasure.maxWidth, 256);

  const measuredWithDefault = computeSmartSidebarBounds({
    contentWidth: 205,
    defaultWidth: 232,
  });
  assert.equal(measuredWithDefault.optimalWidth, 232);
  assert.equal(measuredWithDefault.maxWidth, 256);
});

test('clampSidebarExpandedWidth and calculateSidebarDragWidth enforce dynamic upper cap', () => {
  assert.equal(clampSidebarExpandedWidth(360, 164, 210), 210);
  assert.equal(clampSidebarExpandedWidth(120, 164, 210), 164);
  assert.equal(clampSidebarExpandedWidth(195, 164, 210), 195);

  const dragged = calculateSidebarDragWidth(180, 184, false, {
    collapsedWidth: 68,
    maxExpandedWidth: 208,
  });
  assert.equal(dragged, 208);

  const draggedDown = calculateSidebarDragWidth(-200, 184, false, {
    collapsedWidth: 68,
    maxExpandedWidth: 208,
  });
  assert.equal(draggedDown, 68);
});

test('sidebar collapse toggle and RTL delta normalization behave deterministically', () => {
  assert.equal(shouldCommitSidebarToggle(-30, 150, false), true);
  assert.equal(shouldCommitSidebarToggle(10, 125, false), true);
  assert.equal(shouldCommitSidebarToggle(-10, 175, false), false);

  assert.equal(shouldToggleSidebarOnPointerUp(false, 0, 180, false), true);
  assert.equal(normalizeDragDelta(25, false), 25);
  assert.equal(normalizeDragDelta(25, true), -25);
});
