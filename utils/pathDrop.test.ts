import test from 'node:test';
import assert from 'node:assert/strict';
import {
  decodeFileUriPath,
  extractPathFromDropDataTransfer,
  looksLikeFilesystemPath,
  normalizeDroppedPath,
  selectBestDropTarget,
  type DropTargetHitCandidate,
} from './pathDrop.ts';

test('normalizeDroppedPath trims quotes and decodes file:// URIs', () => {
  assert.equal(normalizeDroppedPath('  "G:\\Media\\Studio Alpha"  '), 'G:\\Media\\Studio Alpha');
  assert.equal(normalizeDroppedPath("'D:\\Games\\Build'"), 'D:\\Games\\Build');
  assert.equal(
    normalizeDroppedPath('file:///G:/Media/Animacje%203D/anastazja'),
    'G:/Media/Animacje 3D/anastazja'
  );
  assert.equal(decodeFileUriPath('file:///mnt/media/archive'), '/mnt/media/archive');
});

test('looksLikeFilesystemPath detects Windows, UNC, POSIX, home, and file URI paths', () => {
  assert.equal(looksLikeFilesystemPath('G:\\Media\\anastazja'), true);
  assert.equal(looksLikeFilesystemPath('C:/Users/Test'), true);
  assert.equal(looksLikeFilesystemPath('\\\\NAS\\Media\\Archive'), true);
  assert.equal(looksLikeFilesystemPath('/mnt/archive/games'), true);
  assert.equal(looksLikeFilesystemPath('~/Downloads'), true);
  assert.equal(looksLikeFilesystemPath('file:///D:/Folder'), true);
  assert.equal(looksLikeFilesystemPath('random search words'), false);
  assert.equal(looksLikeFilesystemPath('https://example.com/page'), false);
});

test('extractPathFromDropDataTransfer handles File.path, text/uri-list, text/plain, and acceptUrls', () => {
  assert.equal(
    extractPathFromDropDataTransfer({
      files: [{ name: 'folder', path: 'G:\\Media\\DroppedFolder' } as unknown as File & { path: string }],
    }),
    'G:\\Media\\DroppedFolder'
  );

  assert.equal(
    extractPathFromDropDataTransfer({
      getData: (fmt) => (fmt === 'text/uri-list' ? '# comment\nfile:///D:/Media/My%20Folder\n' : ''),
    }),
    'D:/Media/My Folder'
  );

  assert.equal(
    extractPathFromDropDataTransfer({
      getData: (fmt) => (fmt === 'text/plain' ? 'https://cdn.example.com/img.png' : ''),
    }),
    null
  );

  assert.equal(
    extractPathFromDropDataTransfer(
      {
        getData: (fmt) => (fmt === 'text/plain' ? 'https://cdn.example.com/img.png' : ''),
      },
      { acceptUrls: true }
    ),
    'https://cdn.example.com/img.png'
  );
});

test('selectBestDropTarget prefers higher priority and deeper nested element, skipping disabled targets', () => {
  const leafNode = {};
  const inputWrapper = {
    isConnected: true,
    contains: (node: unknown) => node === leafNode,
    getBoundingClientRect: () => ({ width: 200, height: 32 }),
  };
  const panelContainer = {
    isConnected: true,
    contains: (node: unknown) => node === leafNode || node === inputWrapper,
    getBoundingClientRect: () => ({ width: 380, height: 900 }),
  };
  const disabledInput = {
    isConnected: true,
    contains: (node: unknown) => node === leafNode,
    getBoundingClientRect: () => ({ width: 200, height: 32 }),
  };

  const candidates: DropTargetHitCandidate[] = [
    { id: 'panel', element: panelContainer, priority: 0, disabled: false },
    { id: 'disabled-input', element: disabledInput, priority: 20, disabled: true },
    { id: 'path-input', element: inputWrapper, priority: 10, disabled: false },
  ];

  assert.equal(selectBestDropTarget(candidates, leafNode)?.id, 'path-input');
  assert.equal(selectBestDropTarget(candidates, panelContainer)?.id, 'panel');
  assert.equal(selectBestDropTarget(candidates, {}) ?? null, null);
});
