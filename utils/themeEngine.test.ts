import test from 'node:test';
import assert from 'node:assert/strict';
import {
  THEME_PRESETS,
  ACCENT_PRESETS,
  BG_PRESETS,
  FG_PRESETS,
  configureThemeEngine,
  applyThemeToDom,
  exportThemeConfig,
  getPresetPalette,
  parseFontStyleAndWeight,
  isAdvancedUiCustomized,
  DEFAULT_ADVANCED_UI_SETTINGS,
} from './themeEngine.ts';

function hexToLuminance(hex: string): number {
  const cleanHex = hex.replace('#', '');
  const r = parseInt(cleanHex.substring(0, 2), 16);
  const g = parseInt(cleanHex.substring(2, 4), 16);
  const b = parseInt(cleanHex.substring(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

test('presets satisfy contrast and light palette availability', () => {
  assert.ok(THEME_PRESETS.length >= 10);
  assert.ok(ACCENT_PRESETS.length >= 6);
  assert.ok(BG_PRESETS.length >= 6);
  assert.ok(FG_PRESETS.length >= 3);

  for (const preset of THEME_PRESETS) {
    const lightPalette = getPresetPalette(preset, 'light');
    assert.ok(lightPalette.bg);
    assert.ok(hexToLuminance(lightPalette.bg) > 180, `${preset.id} light bg luminance`);
  }
});

test('parseFontStyleAndWeight and isAdvancedUiCustomized work accurately', () => {
  assert.deepEqual(parseFontStyleAndWeight('Bold Italic'), { weight: 700, style: 'italic' });
  assert.deepEqual(parseFontStyleAndWeight(''), { weight: 400, style: 'normal' });
  assert.equal(isAdvancedUiCustomized(undefined), false);
  assert.equal(isAdvancedUiCustomized(DEFAULT_ADVANCED_UI_SETTINGS), false);
  assert.equal(isAdvancedUiCustomized({ ui_font_size: 16 }), true);
  assert.equal(isAdvancedUiCustomized({ sidebar_show_language: false }), true);
  assert.equal(isAdvancedUiCustomized({ sidebar_show_theme_toggle: false }), true);
  assert.equal(isAdvancedUiCustomized({ sidebar_show_logs: false }), true);
});

test('applyThemeToDom applies CSS variables and calls configured syncWindowTheme callback', () => {
  const mockStyle: Record<string, string> = {};
  const mockAttributes: Record<string, string> = {};
  const syncCalls: Array<{ bg: string; fg?: string; isDark?: boolean }> = [];

  const fakeElement = {
    style: {
      setProperty: (k: string, v: string) => {
        mockStyle[k] = v;
      },
      getPropertyValue: (k: string) => mockStyle[k] || '',
    },
    setAttribute: (k: string, v: string) => {
      mockAttributes[k] = v;
    },
    removeAttribute: (k: string) => {
      delete mockAttributes[k];
    },
  };

  const originalDoc = (globalThis as unknown as { document?: unknown }).document;
  const originalWindow = (globalThis as unknown as { window?: unknown }).window;
  const originalLocalStorage = (globalThis as unknown as { localStorage?: unknown }).localStorage;

  try {
    (globalThis as unknown as { document: unknown }).document = {
      documentElement: fakeElement,
      body: fakeElement,
    };
    (globalThis as unknown as { window: unknown }).window = {
      matchMedia: () => ({ matches: false }),
    };
    const storedKeys: Record<string, string> = {};
    (globalThis as unknown as { localStorage: unknown }).localStorage = {
      setItem: (k: string, v: string) => {
        storedKeys[k] = v;
      },
      getItem: (k: string) => storedKeys[k] ?? null,
      removeItem: (k: string) => {
        delete storedKeys[k];
      },
    };

    configureThemeEngine({
      storagePrefix: 'myapp_',
      syncWindowTheme: (bg, fg, isDark) => {
        syncCalls.push({ bg, fg, isDark });
      },
    });

    applyThemeToDom({
      theme: 'dark',
      theme_preset: 'chatgpt',
      accent_color: '#3b82f6',
      bg_color: '#181818',
      fg_color: '#ffffff',
      ui_font_size: 15,
    });

    assert.equal(mockAttributes['data-theme'], 'dark');
    assert.equal(mockStyle['--accent'], '#3b82f6');
    assert.equal(mockStyle['--bg'], '#181818');
    assert.equal(storedKeys['myapp_theme'], 'dark');
    assert.equal(storedKeys['myapp_accent'], '#3b82f6');
    assert.equal(storedKeys['ocr_theme'], undefined);
    assert.equal(syncCalls.length, 1);
    assert.equal(syncCalls[0].isDark, true);
  } finally {
    configureThemeEngine({ syncWindowTheme: undefined, storagePrefix: undefined });
    if (originalDoc !== undefined) {
      (globalThis as unknown as { document?: unknown }).document = originalDoc;
    } else {
      delete (globalThis as { document?: unknown }).document;
    }
    if (originalWindow !== undefined) {
      (globalThis as unknown as { window?: unknown }).window = originalWindow;
    } else {
      delete (globalThis as { window?: unknown }).window;
    }
    if (originalLocalStorage !== undefined) {
      (globalThis as unknown as { localStorage?: unknown }).localStorage = originalLocalStorage;
    } else {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    }
  }
});

test('exportThemeConfig serializes JSON theme payload and triggers download', async () => {
  const mockAnchor = { href: '', download: '', clickCount: 0, click() { this.clickCount += 1; } };
  let capturedBlob: Blob | null = null;
  let revokedUrl = '';
  const origDocument = (globalThis as unknown as { document?: unknown }).document;
  const origCreateObjectURL = URL.createObjectURL;
  const origRevokeObjectURL = URL.revokeObjectURL;

  try {
    (globalThis as unknown as { document: unknown }).document = {
      createElement: () => mockAnchor,
      body: {
        appendChild: () => {},
        removeChild: () => {},
      },
    };
    URL.createObjectURL = (blob: Blob | MediaSource) => {
      capturedBlob = blob as Blob;
      return 'blob:mock-theme-url';
    };
    URL.revokeObjectURL = (url: string) => {
      revokedUrl = url;
    };

    configureThemeEngine({ exportFilePrefix: 'myapp' });
    exportThemeConfig({ theme_preset: 'nord', dark_theme_preset: 'dracula' }, 'dark');

    assert.equal(mockAnchor.download, 'myapp-theme-dracula-dark.json');
    assert.equal(mockAnchor.clickCount, 1);
    assert.equal(revokedUrl, 'blob:mock-theme-url');
    assert.ok(capturedBlob);
    assert.equal(capturedBlob.type, 'application/json');
    const parsed = JSON.parse(await capturedBlob.text()) as Record<string, unknown>;
    assert.equal(parsed.mode, 'dark');
    assert.equal(parsed.theme_preset, 'dracula');
  } finally {
    configureThemeEngine({ exportFilePrefix: undefined });
    URL.createObjectURL = origCreateObjectURL;
    URL.revokeObjectURL = origRevokeObjectURL;
    if (origDocument !== undefined) {
      (globalThis as unknown as { document?: unknown }).document = origDocument;
    } else {
      delete (globalThis as { document?: unknown }).document;
    }
  }
});
