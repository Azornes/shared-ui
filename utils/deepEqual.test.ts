import test from 'node:test';
import assert from 'node:assert/strict';
import { deepEqualJson } from './deepEqual.ts';

test('deepEqualJson compares primitives, null, undefined, and NaN accurately', () => {
  assert.equal(deepEqualJson(1, 1), true);
  assert.equal(deepEqualJson(1, 2), false);
  assert.equal(deepEqualJson('abc', 'abc'), true);
  assert.equal(deepEqualJson('abc', 'abd'), false);
  assert.equal(deepEqualJson(true, true), true);
  assert.equal(deepEqualJson(true, false), false);
  assert.equal(deepEqualJson(null, null), true);
  assert.equal(deepEqualJson(null, undefined), false);
  assert.equal(deepEqualJson(null, {}), false);
  assert.equal(deepEqualJson(NaN, NaN), true);
  assert.equal(deepEqualJson(0, -0), true);
});

test('deepEqualJson compares nested objects independently of key insertion order', () => {
  const a = { ocr: { engine: 'rapid', multi: ['a', 'b'] }, ui: { theme: 'dark', zoom: 1 } };
  const b = { ui: { zoom: 1, theme: 'dark' }, ocr: { multi: ['a', 'b'], engine: 'rapid' } };
  assert.equal(deepEqualJson(a, b), true);

  const c = { ui: { zoom: 1, theme: 'light' }, ocr: { multi: ['a', 'b'], engine: 'rapid' } };
  assert.equal(deepEqualJson(a, c), false);
});

test('deepEqualJson treats omitted object keys and undefined-valued keys equivalently like JSON.stringify', () => {
  assert.equal(deepEqualJson({ a: 1, b: undefined }, { a: 1 }), true);
  assert.equal(deepEqualJson({ a: 1 }, { a: 1, b: undefined }), true);
  assert.equal(deepEqualJson({ a: 1, b: null }, { a: 1 }), false);
  assert.equal(deepEqualJson({ a: 1, b: '' }, { a: 1 }), false);
});

test('deepEqualJson distinguishes arrays from objects and compares array order strictly', () => {
  assert.equal(deepEqualJson([1, 2, 3], [1, 2, 3]), true);
  assert.equal(deepEqualJson([1, 2, 3], [1, 3, 2]), false);
  assert.equal(deepEqualJson([1, 2], [1, 2, 3]), false);
  assert.equal(deepEqualJson([], {}), false);
  assert.equal(deepEqualJson({}, []), false);
  assert.equal(deepEqualJson([{ id: 1 }, { id: 2 }], [{ id: 1 }, { id: 2 }]), true);
  assert.equal(deepEqualJson([{ id: 1 }, { id: 2 }], [{ id: 1 }, { id: 3 }]), false);
});

test('deepEqualJson short-circuits on shared references for large trees', () => {
  const largeSection = {
    entries: Array.from({ length: 200 }, (_, i) => ({ id: `e-${i}`, ms: i * 10 })),
  };
  const base = {
    ui: { theme: 'dark' },
    data: { large: largeSection },
  };
  const updatedSame = { ...base };
  const updatedDiff = {
    ...base,
    ui: { theme: 'light' },
  };
  assert.equal(deepEqualJson(base, updatedSame), true);
  assert.equal(deepEqualJson(base, updatedDiff), false);
});
