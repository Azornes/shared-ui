import test from 'node:test';
import assert from 'node:assert/strict';
import {
  writeTextToClipboard,
  readTextFromClipboard,
  resolveCopyTitle,
  resolveCopyLabel,
} from './clipboard.ts';

test('writeTextToClipboard returns false when text is empty', async () => {
  const result = await writeTextToClipboard('');
  assert.equal(result, false);
});

test('writeTextToClipboard returns false when navigator is undefined', async () => {
  const origNavigator = (globalThis as unknown as { navigator?: unknown }).navigator;
  try {
    delete (globalThis as { navigator?: unknown }).navigator;
    const result = await writeTextToClipboard('test');
    assert.equal(result, false);
  } finally {
    if (origNavigator !== undefined) {
      (globalThis as unknown as { navigator?: unknown }).navigator = origNavigator;
    }
  }
});

test('writeTextToClipboard and readTextFromClipboard succeed with mock navigator.clipboard', async () => {
  const origNavigator = (globalThis as unknown as { navigator?: unknown }).navigator;
  let clipboardData = '';
  const mockNavigator = {
    clipboard: {
      writeText: async (text: string) => {
        clipboardData = text;
      },
      readText: async () => clipboardData,
    },
  };

  try {
    (globalThis as unknown as { navigator: typeof mockNavigator }).navigator = mockNavigator;

    const writeSuccess = await writeTextToClipboard('Shared UI Text');
    assert.equal(writeSuccess, true);
    assert.equal(clipboardData, 'Shared UI Text');

    const readValue = await readTextFromClipboard();
    assert.equal(readValue, 'Shared UI Text');
  } finally {
    if (origNavigator !== undefined) {
      (globalThis as unknown as { navigator?: unknown }).navigator = origNavigator;
    } else {
      delete (globalThis as { navigator?: unknown }).navigator;
    }
  }
});

test('resolveCopyTitle and resolveCopyLabel pick expected strings', () => {
  assert.equal(resolveCopyTitle(false, 'Copy text', 'Copied!'), 'Copy text');
  assert.equal(resolveCopyTitle(true, 'Copy text', 'Copied!'), 'Copied!');
  assert.equal(resolveCopyLabel(false, 'Copy', 'Copied'), 'Copy');
  assert.equal(resolveCopyLabel(true, 'Copy', 'Copied'), 'Copied');
  assert.equal(resolveCopyLabel(false, undefined, undefined), undefined);
});
