import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateVirtualRange } from './virtualListMath.ts';

test('calculateVirtualRange returns empty range for 0 items or non-positive height', () => {
  const res = calculateVirtualRange({
    itemCount: 0,
    itemHeight: 80,
    viewportHeight: 600,
    scrollTop: 0,
  });
  assert.equal(res.visibleCount, 0);
  assert.equal(res.endIndex, -1);
  assert.equal(res.totalHeight, 0);

  const zeroHeight = calculateVirtualRange({
    itemCount: 10,
    itemHeight: 0,
    viewportHeight: 600,
    scrollTop: 0,
  });
  assert.equal(zeroHeight.visibleCount, 0);
  assert.equal(zeroHeight.endIndex, -1);
});

test('calculateVirtualRange computes bounded window with overscan at top, middle, and bottom', () => {
  const top = calculateVirtualRange({
    itemCount: 500,
    itemHeight: 100,
    viewportHeight: 500,
    scrollTop: 0,
    overscan: 3,
  });
  assert.equal(top.startIndex, 0);
  assert.equal(top.endIndex, 8);
  assert.equal(top.offsetTop, 0);
  assert.equal(top.totalHeight, 50000);

  const mid = calculateVirtualRange({
    itemCount: 500,
    itemHeight: 100,
    viewportHeight: 500,
    scrollTop: 2000,
    overscan: 2,
  });
  assert.equal(mid.startIndex, 18);
  assert.equal(mid.endIndex, 27);
  assert.equal(mid.offsetTop, 1800);

  const bottom = calculateVirtualRange({
    itemCount: 500,
    itemHeight: 100,
    viewportHeight: 500,
    scrollTop: 49600,
    overscan: 4,
  });
  assert.equal(bottom.endIndex, 499);
  assert.ok(bottom.startIndex <= 492);
});
