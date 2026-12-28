import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_VERSION_MAX_FAILURE_RETRIES,
  computeVersionRetryDelayMs,
} from './useResourceVersionChecks.ts';

test('computeVersionRetryDelayMs applies exponential backoff and caps retries', () => {
  const base = 5 * 60 * 1000;
  assert.equal(DEFAULT_VERSION_MAX_FAILURE_RETRIES, 3);
  assert.equal(computeVersionRetryDelayMs(base, 0, 3), base);
  assert.equal(computeVersionRetryDelayMs(base, 1, 3), base * 2);
  assert.equal(computeVersionRetryDelayMs(base, 2, 3), base * 4);
  assert.equal(computeVersionRetryDelayMs(base, 3, 3), null);
  assert.equal(computeVersionRetryDelayMs(base, 10, 3), null);
});

test('computeVersionRetryDelayMs disables retries on invalid or non-positive bounds', () => {
  assert.equal(computeVersionRetryDelayMs(0, 0, 3), null);
  assert.equal(computeVersionRetryDelayMs(-1000, 0, 3), null);
  assert.equal(computeVersionRetryDelayMs(Number.NaN, 0, 3), null);
  assert.equal(computeVersionRetryDelayMs(1000, 0, 0), null);
  assert.equal(computeVersionRetryDelayMs(1000, 0, -1), null);
  assert.equal(computeVersionRetryDelayMs(1000, -1, 3), null);
});
