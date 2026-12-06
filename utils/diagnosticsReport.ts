import type { LogEntry } from '../services/logger.ts';
import type { SystemDiagnostics } from '../types/index.ts';

export interface DiagnosticReportOptions {
  appName?: string;
  appVersion?: string;
  environmentLabel?: string;
  diagnostics?: SystemDiagnostics | null;
  logs?: readonly LogEntry[];
  maxLogEntries?: number;
  locale?: string;
  userAgent?: string;
  generatedAt?: string;
}

function formatDetails(details: unknown): string {
  if (details === undefined || details === null) return '';
  if (typeof details === 'string') return details;
  try {
    return JSON.stringify(details);
  } catch {
    return String(details);
  }
}

/**
 * Formats a compact, clipboard-friendly diagnostic report containing
 * environment metadata and recent warnings/errors for bug reports.
 */
export function formatDiagnosticReport({
  appName = 'Application',
  appVersion,
  environmentLabel,
  diagnostics,
  logs = [],
  maxLogEntries = 20,
  locale,
  userAgent,
  generatedAt = new Date().toISOString(),
}: DiagnosticReportOptions): string {
  const version = appVersion || diagnostics?.app_version || 'unknown';
  const osInfo = diagnostics
    ? `${diagnostics.os} (${diagnostics.arch})`
    : 'N/A';

  const lines: string[] = [
    `=== ${appName} — Diagnostic Report ===`,
    `Generated: ${generatedAt}`,
    `Version: ${version}`,
  ];

  if (environmentLabel) {
    lines.push(`Environment: ${environmentLabel}`);
  }
  lines.push(`OS / Arch: ${osInfo}`);
  if (diagnostics?.log_dir) {
    lines.push(`Logs Directory: ${diagnostics.log_dir}`);
  }
  if (locale) {
    lines.push(`Locale: ${locale}`);
  }
  if (userAgent) {
    lines.push(`User-Agent: ${userAgent}`);
  }

  const errorCount = logs.filter((l) => l.level === 'error').length;
  const warnCount = logs.filter((l) => l.level === 'warn').length;
  lines.push(`Log Summary: ${logs.length} total (${errorCount} errors, ${warnCount} warnings)`);

  const notable = logs
    .filter((l) => l.level === 'error' || l.level === 'warn')
    .slice(-maxLogEntries);

  lines.push('');
  lines.push(`--- Recent Errors & Warnings (up to ${maxLogEntries}) ---`);

  if (notable.length === 0) {
    lines.push('(none)');
  } else {
    for (const entry of notable) {
      const detailStr = formatDetails(entry.details);
      const base = `[${entry.timestamp}] [${entry.level.toUpperCase()}] [${entry.source}] ${entry.message}`;
      lines.push(detailStr ? `${base} | ${detailStr}` : base);
    }
  }

  return lines.join('\n');
}
