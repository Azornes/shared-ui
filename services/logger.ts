export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogEntry {
  id: string;
  timestamp: string; // HH:mm:ss.SSS
  isoDate: string;
  level: LogLevel;
  source: string;
  message: string;
  details?: unknown;
}

export interface LoggerStats {
  total: number;
  error: number;
  warn: number;
  info: number;
  debug: number;
}

export interface LoggerConfigureOptions {
  appName?: string;
  storageKey?: string;
  exportTitle?: string;
  initMessage?: string;
  onSyncLog?: (level: LogLevel, source: string, message: string) => Promise<void> | void;
}

const MAX_LOGS = 1000;
const MAX_PERSISTED_LOGS = 100;

class LoggerService {
  private logs: LogEntry[] = [];
  private listeners: Set<() => void> = new Set();
  private isInitialized = false;
  private appName = 'App';
  private storageKey = 'app_recent_logs_cache';
  private exportTitle = 'APPLICATION - EVENT LOG';
  private initMessage = 'Zainicjalizowano podsystem diagnostyki i logów.';
  private onSyncLog?: (level: LogLevel, source: string, message: string) => Promise<void> | void;

  constructor() {
    this.loadPersistedLogs();
  }

  public configure(options: LoggerConfigureOptions): void {
    const prevKey = this.storageKey;
    if (options.appName !== undefined) this.appName = options.appName;
    if (options.storageKey !== undefined) this.storageKey = options.storageKey;
    if (options.exportTitle !== undefined) this.exportTitle = options.exportTitle;
    if (options.initMessage !== undefined) this.initMessage = options.initMessage;
    if (options.onSyncLog !== undefined) this.onSyncLog = options.onSyncLog;

    if (options.storageKey && options.storageKey !== prevKey) {
      this.loadPersistedLogs();
      this.notify();
    }
  }

  private loadPersistedLogs(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const saved = localStorage.getItem(this.storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          this.logs = parsed.slice(-MAX_PERSISTED_LOGS);
        }
      }
    } catch {
      // Ignore localStorage errors
    }
  }

  private savePersistedLogs(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const toSave = this.logs.slice(-MAX_PERSISTED_LOGS);
      localStorage.setItem(this.storageKey, JSON.stringify(toSave));
    } catch {
      // Ignore quota errors
    }
  }

  public init(): void {
    if (this.isInitialized || typeof window === 'undefined') return;
    this.isInitialized = true;

    window.addEventListener('error', (event) => {
      this.error(
        'WindowError',
        event.message || 'Unhandled script error',
        {
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno,
          error: event.error?.stack || event.error,
        }
      );
    });

    window.addEventListener('unhandledrejection', (event) => {
      const reason = event.reason;
      const message =
        typeof reason === 'string'
          ? reason
          : reason?.message || JSON.stringify(reason);
      this.error('UnhandledPromise', `Unhandled rejection: ${message}`, {
        reason: reason?.stack || reason,
      });
    });

    this.info(this.appName, this.initMessage);
  }

  private createTimestamp(): { display: string; iso: string } {
    const now = new Date();
    const pad = (n: number, z = 2) => String(n).padStart(z, '0');
    const hh = pad(now.getHours());
    const mm = pad(now.getMinutes());
    const ss = pad(now.getSeconds());
    const ms = pad(now.getMilliseconds(), 3);
    return {
      display: `${hh}:${mm}:${ss}.${ms}`,
      iso: now.toISOString(),
    };
  }

  private formatDetails(details?: unknown): unknown {
    if (!details) return undefined;
    if (details instanceof Error) {
      return {
        name: details.name,
        message: details.message,
        stack: details.stack,
      };
    }
    return details;
  }

  public addLog(
    level: LogLevel,
    source: string,
    message: string,
    details?: unknown
  ): LogEntry {
    const { display, iso } = this.createTimestamp();
    const formattedDetails = this.formatDetails(details);

    const entry: LogEntry = {
      id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      timestamp: display,
      isoDate: iso,
      level,
      source: source || 'General',
      message: String(message || ''),
      details: formattedDetails,
    };

    this.logs.push(entry);
    if (this.logs.length > MAX_LOGS) {
      this.logs = this.logs.slice(-MAX_LOGS);
    }

    this.savePersistedLogs();
    this.notify();

    if (this.onSyncLog) {
      try {
        Promise.resolve(this.onSyncLog(level, source, message)).catch(() => {
          // Ignore backend log sync failures to prevent infinite loops
        });
      } catch {
        // Ignore
      }
    }

    return entry;
  }

  public info(source: string, message: string, details?: unknown): LogEntry {
    return this.addLog('info', source, message, details);
  }

  public warn(source: string, message: string, details?: unknown): LogEntry {
    return this.addLog('warn', source, message, details);
  }

  public error(source: string, message: string, details?: unknown): LogEntry {
    return this.addLog('error', source, message, details);
  }

  public debug(source: string, message: string, details?: unknown): LogEntry {
    return this.addLog('debug', source, message, details);
  }

  public getLogs(): LogEntry[] {
    return [...this.logs];
  }

  public getStats(): LoggerStats {
    const stats: LoggerStats = { total: 0, error: 0, warn: 0, info: 0, debug: 0 };
    for (const log of this.logs) {
      stats.total++;
      if (log.level in stats) {
        stats[log.level]++;
      }
    }
    return stats;
  }

  public getErrorCount(): number {
    return this.logs.filter((l) => l.level === 'error').length;
  }

  public clear(): void {
    this.logs = [];
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.removeItem(this.storageKey);
      } catch {
        // Ignore
      }
    }
    this.notify();
    this.info('Logger', 'Wyczyszczono pamięć podręczną dziennika zdarzeń.');
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    for (const listener of this.listeners) {
      try {
        listener();
      } catch (err) {
        console.error('Logger listener error:', err);
      }
    }
  }

  public formatLogAsText(entry: LogEntry): string {
    let out = `[${entry.isoDate}] [${entry.level.toUpperCase().padEnd(5)}] [${entry.source}] ${entry.message}`;
    if (entry.details) {
      try {
        const detStr =
          typeof entry.details === 'string'
            ? entry.details
            : JSON.stringify(entry.details, null, 2);
        out += `\n    Details: ${detStr.replace(/\n/g, '\n    ')}`;
      } catch {
        out += `\n    Details: [Unserializable Object]`;
      }
    }
    return out;
  }

  public exportLogsAsText(filteredLogs?: LogEntry[]): string {
    const targetLogs = filteredLogs || this.logs;
    const stats = this.getStats();
    const header = [
      '======================================================================',
      `  ${this.exportTitle}`,
      '======================================================================',
      `Export date:     ${new Date().toLocaleString()}`,
      `Entries count:   ${targetLogs.length} (Errors: ${stats.error}, Warnings: ${stats.warn}, Info: ${stats.info})`,
      '======================================================================',
      '',
    ].join('\n');

    const body = targetLogs.map((l) => this.formatLogAsText(l)).join('\n');
    return `${header}${body}\n`;
  }
}

export const logger = new LoggerService();
