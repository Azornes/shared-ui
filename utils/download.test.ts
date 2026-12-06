import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadTextFile } from './download.ts';

interface MockAnchor {
  href: string;
  download: string;
  click: () => void;
}

test('downloadTextFile creates blob, triggers anchor click and cleans up resources', () => {
  let createdElementTag = '';
  let appended = false;
  let clicked = false;
  let removed = false;
  let revokedUrl = '';

  const mockAnchor: MockAnchor = {
    href: '',
    download: '',
    click: () => {
      clicked = true;
    },
  };

  const origDocument = (globalThis as unknown as { document?: unknown }).document;
  const origRevoke = URL.revokeObjectURL;

  try {
    (globalThis as unknown as { document: unknown }).document = {
      createElement: (tag: string) => {
        createdElementTag = tag;
        return mockAnchor;
      },
      body: {
        appendChild: (el: unknown) => {
          if (el === mockAnchor) appended = true;
        },
        removeChild: (el: unknown) => {
          if (el === mockAnchor) removed = true;
        },
      },
    };

    URL.revokeObjectURL = (url: string) => {
      revokedUrl = url;
    };

    downloadTextFile('Test content', 'test-file.txt', 'text/plain');

    assert.equal(createdElementTag, 'a');
    assert.equal(mockAnchor.download, 'test-file.txt');
    assert.ok(mockAnchor.href.startsWith('blob:'));
    assert.equal(appended, true);
    assert.equal(clicked, true);
    assert.equal(removed, true);
    assert.equal(revokedUrl, mockAnchor.href);
  } finally {
    if (origDocument !== undefined) {
      (globalThis as unknown as { document?: unknown }).document = origDocument;
    } else {
      delete (globalThis as { document?: unknown }).document;
    }
    URL.revokeObjectURL = origRevoke;
  }
});
