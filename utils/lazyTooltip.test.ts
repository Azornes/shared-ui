import test from 'node:test';
import assert from 'node:assert/strict';
import { registerLazyTooltip, resolveLazyTooltip } from './lazyTooltip.ts';

function createFakeElement(): HTMLElement {
  return {} as HTMLElement;
}

test('registerLazyTooltip lazily evaluates and trims tooltip content', () => {
  const el = createFakeElement();
  let calls = 0;

  const unregister = registerLazyTooltip(el, () => {
    calls += 1;
    return '  <b>Token breakdown</b>  ';
  });

  assert.equal(calls, 0);
  assert.equal(resolveLazyTooltip(el), '<b>Token breakdown</b>');
  assert.equal(calls, 1);

  unregister();
  assert.equal(resolveLazyTooltip(el), null);
});

test('registerLazyTooltip cleanup does not remove a newer resolver for the same element', () => {
  const el = createFakeElement();

  const unregisterFirst = registerLazyTooltip(el, () => 'first');
  const unregisterSecond = registerLazyTooltip(el, () => 'second');

  unregisterFirst();
  assert.equal(resolveLazyTooltip(el), 'second');

  unregisterSecond();
  assert.equal(resolveLazyTooltip(el), null);
});

test('resolveLazyTooltip returns empty string when registered resolver yields whitespace', () => {
  const el = createFakeElement();
  const unregister = registerLazyTooltip(el, () => '   ');

  assert.equal(resolveLazyTooltip(el), '');
  unregister();
});
