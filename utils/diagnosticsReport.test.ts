import test from 'node:test';
import assert from 'node:assert/strict';
import { formatDiagnosticReport } from './diagnosticsReport.ts';

test('formatDiagnosticReport includes metadata and filters recent warnings/errors', () => {
  const report = formatDiagnosticReport({
    appName: 'Visiglot Desktop',
    appVersion: '2.1.0',
    environmentLabel: 'Visiglot Desktop (Tauri 2 + Rust)',
    diagnostics: {
      app_version: '2.1.0',
      os: 'windows',
      arch: 'x86_64',
      log_dir: 'C:\\Users\\Demo\\logs',
    },
    locale: 'pl',
    generatedAt: '2026-01-01T12:00:00.000Z',
    logs: [
      {
        id: '1',
        timestamp: '12:00:01.000',
        isoDate: '2026-01-01T12:00:01.000Z',
        level: 'info',
        source: 'App',
        message: 'Started',
      },
      {
        id: '2',
        timestamp: '12:00:02.000',
        isoDate: '2026-01-01T12:00:02.000Z',
        level: 'warn',
        source: 'OCR',
        message: 'Slow response',
      },
      {
        id: '3',
        timestamp: '12:00:03.000',
        isoDate: '2026-01-01T12:00:03.000Z',
        level: 'error',
        source: 'API',
        message: 'Timeout',
        details: { code: 504 },
      },
    ],
  });

  assert.ok(report.includes('=== Visiglot Desktop — Diagnostic Report ==='));
  assert.ok(report.includes('Version: 2.1.0'));
  assert.ok(report.includes('OS / Arch: windows (x86_64)'));
  assert.ok(report.includes('Logs Directory: C:\\Users\\Demo\\logs'));
  assert.ok(report.includes('3 total (1 errors, 1 warnings)'));
  assert.ok(report.includes('[WARN] [OCR] Slow response'));
  assert.ok(report.includes('[ERROR] [API] Timeout | {"code":504}'));
  assert.ok(!report.includes('[INFO] [App] Started'));
});

test('formatDiagnosticReport handles empty logs cleanly', () => {
  const report = formatDiagnosticReport({ appName: 'Demo', logs: [] });
  assert.ok(report.includes('=== Demo — Diagnostic Report ==='));
  assert.ok(report.includes('(none)'));
});
