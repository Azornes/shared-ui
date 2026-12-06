import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  ScrollText,
  X,
  Search,
  Trash2,
  Download,
  FolderOpen,
  AlertCircle,
  AlertTriangle,
  Info,
  ChevronDown,
  ChevronRight,
  Server,
  RefreshCw,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { logger, type LogEntry, type LogLevel } from '../services/logger.ts';
import type { SystemDiagnostics } from '../types/index.ts';
import { CopyButton } from './CopyButton.tsx';
import { downloadTextFile } from '../utils/download.ts';
import { Modal } from './Modal.tsx';

export interface LogViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialFilter?: LogLevel | 'all' | 'backend';
  initialSearchQuery?: string;
  title?: string;
  subtitle?: string;
  appVersion?: string;
  exportFilePrefix?: string;
  backendTabLabel?: string;
  backendFileName?: string;
  diagnostics?: SystemDiagnostics | null;
  onLoadDiagnostics?: () => Promise<SystemDiagnostics | null>;
  onLoadBackendLogs?: () => Promise<string[]>;
  onOpenLogsFolder?: () => Promise<void> | void;
}

export const LogViewerModal: React.FC<LogViewerModalProps> = ({
  isOpen,
  onClose,
  initialFilter = 'all',
  initialSearchQuery = '',
  title,
  subtitle,
  appVersion = '1.0.0',
  exportFilePrefix = 'app',
  backendTabLabel,
  backendFileName = 'backend.log',
  diagnostics: externalDiagnostics,
  onLoadDiagnostics,
  onLoadBackendLogs,
  onOpenLogsFolder,
}) => {
  const { t } = useTranslation();
  const [logs, setLogs] = useState<LogEntry[]>(() => logger.getLogs());
  const [filterLevel, setFilterLevel] = useState<LogLevel | 'all' | 'backend'>(initialFilter);
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [autoScroll, setAutoScroll] = useState(true);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const [backendLogs, setBackendLogs] = useState<string[]>([]);
  const [isLoadingBackend, setIsLoadingBackend] = useState(false);
  const [backendError, setBackendError] = useState<string | null>(null);

  const [internalDiagnostics, setInternalDiagnostics] = useState<SystemDiagnostics | null>(null);
  const diagnostics = externalDiagnostics ?? internalDiagnostics;

  const scrollRef = useRef<HTMLDivElement>(null);
  const [prevIsOpen, setPrevIsOpen] = useState(false);

  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setFilterLevel(initialFilter);
      setSearchQuery(initialSearchQuery ?? '');
      setLogs(logger.getLogs());
    }
  }

  useEffect(() => {
    if (!isOpen) return;

    const unsubscribe = logger.subscribe(() => {
      setLogs(logger.getLogs());
    });

    if (onLoadDiagnostics) {
      onLoadDiagnostics()
        .then((diag) => {
          if (diag) setInternalDiagnostics(diag);
        })
        .catch(() => {});
    }

    return () => {
      unsubscribe();
    };
  }, [isOpen, onLoadDiagnostics]);

  const loadBackendLogs = useCallback(async () => {
    if (!onLoadBackendLogs) {
      setBackendLogs([]);
      return;
    }
    setIsLoadingBackend(true);
    setBackendError(null);
    try {
      const lines = await onLoadBackendLogs();
      setBackendLogs(lines);
    } catch (err: unknown) {
      setBackendError(String(err));
    } finally {
      setIsLoadingBackend(false);
    }
  }, [onLoadBackendLogs]);

  useEffect(() => {
    if (!isOpen || filterLevel !== 'backend') return;
    let active = true;
    void Promise.resolve().then(() => {
      if (active) {
        return loadBackendLogs();
      }
      return undefined;
    });
    return () => {
      active = false;
    };
  }, [isOpen, filterLevel, loadBackendLogs]);

  useEffect(() => {
    if (autoScroll && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs, backendLogs, filterLevel, autoScroll]);

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      if (filterLevel !== 'all' && filterLevel !== 'backend' && log.level !== filterLevel) {
        return false;
      }
      if (!searchQuery.trim()) return true;

      const query = searchQuery.toLowerCase();
      const inMsg = log.message.toLowerCase().includes(query);
      const inSrc = log.source.toLowerCase().includes(query);
      let inDet = false;
      if (log.details) {
        try {
          inDet = JSON.stringify(log.details).toLowerCase().includes(query);
        } catch {
          inDet = false;
        }
      }
      return inMsg || inSrc || inDet;
    });
  }, [logs, filterLevel, searchQuery]);

  const filteredBackendLogs = useMemo(() => {
    if (!searchQuery.trim()) return backendLogs;
    const query = searchQuery.toLowerCase();
    return backendLogs.filter((line) => line.toLowerCase().includes(query));
  }, [backendLogs, searchQuery]);

  const stats = useMemo(() => {
    void logs;
    return logger.getStats();
  }, [logs]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const getCopyAllText = () => {
    if (filterLevel === 'backend') {
      return filteredBackendLogs.join('\n');
    }
    return logger.exportLogsAsText(filteredLogs);
  };

  const handleExportToFile = () => {
    const text =
      filterLevel === 'backend'
        ? filteredBackendLogs.join('\n')
        : logger.exportLogsAsText(filteredLogs);
    const filename = `${exportFilePrefix}-logs-${new Date().toISOString().replace(/[:.]/g, '-')}.log`;
    downloadTextFile(text, filename);
  };

  const handleOpenLogFolder = async () => {
    if (!onOpenLogsFolder) return;
    try {
      await onOpenLogsFolder();
    } catch (err) {
      logger.error('LogViewer', `Nie udało się otworzyć folderu logów: ${err}`);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2">
          <span>{title || t('logViewer.title', { defaultValue: 'Dziennik Zdarzeń i Diagnostyka' })}</span>
          <span className="text-[11px] px-2 py-0.5 rounded-full font-mono font-medium bg-[var(--bg)] border border-[var(--border)] text-[var(--fg-dim)]">
            v{diagnostics?.app_version || appVersion}
          </span>
        </div>
      }
      subtitle={subtitle || t('logViewer.subtitle', { defaultValue: 'Podgląd logów aplikacji, błędów i diagnostyki systemu' })}
      icon={<ScrollText size={18} className="text-[var(--accent)]" />}
      maxWidth="1024px"
      height="88vh"
      maxHeight="820px"
      cardClassName="w-full"
      bodyClassName="p-0 flex flex-col overflow-hidden"
      headerActions={
        <>
          {onOpenLogsFolder && (
            <button
              type="button"
              onClick={handleOpenLogFolder}
              className="px-2.5 py-1.5 text-xs font-medium rounded-md bg-[var(--bg)] border border-[var(--border)] hover:border-[var(--accent)] hover:text-[var(--accent)] text-[var(--fg-dim)] flex items-center gap-1.5 transition-colors cursor-pointer"
              title={t('logViewer.openFolderTitle', { defaultValue: 'Otwórz folder logów w Eksploratorze' })}
            >
              <FolderOpen size={14} />
              <span className="hidden sm:inline">{t('logViewer.openFolder', { defaultValue: 'Folder logów' })}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleExportToFile}
            className="px-2.5 py-1.5 text-xs font-medium rounded-md bg-[var(--bg)] border border-[var(--border)] hover:border-[var(--accent)] hover:text-[var(--accent)] text-[var(--fg-dim)] flex items-center gap-1.5 transition-colors cursor-pointer"
            title={t('logViewer.exportTitle', { defaultValue: 'Eksportuj dziennik do pliku tekstowego .log' })}
          >
            <Download size={14} />
            <span className="hidden sm:inline">{t('logViewer.export', { defaultValue: 'Eksportuj' })}</span>
          </button>
          <CopyButton
            text={getCopyAllText}
            size={14}
            className="px-2.5 py-1.5 text-xs font-medium rounded-md bg-[var(--accent)] text-white hover:brightness-110 flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            title={t('logViewer.copyAllTitle', { defaultValue: 'Kopiuj wszystkie widoczne logi do schowka' })}
            label={t('logViewer.copyAll', { defaultValue: 'Kopiuj wszystkie' })}
            copiedLabel={t('logViewer.copied', { defaultValue: 'Skopiowano!' })}
          />
        </>
      }
    >
      <div className="flex flex-col h-full overflow-hidden">
        <div className="px-5 py-2.5 bg-[var(--bg)] border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1 overflow-x-auto text-xs py-0.5">
            <button
              type="button"
              onClick={() => setFilterLevel('all')}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors flex items-center gap-1.5 ${
                filterLevel === 'all'
                  ? 'bg-[var(--panel)] border border-[var(--border-strong)] text-[var(--fg-heading)] shadow-sm'
                  : 'text-[var(--fg-dim)] hover:text-[var(--fg)]'
              }`}
            >
              <span>{t('logViewer.all', { defaultValue: 'Wszystkie' })}</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-[var(--control-bg)] text-[var(--fg-dim)] border border-[var(--border)]">
                {stats.total}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFilterLevel('error')}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors flex items-center gap-1.5 border ${
                filterLevel === 'error'
                  ? 'bg-[color-mix(in_srgb,var(--c-errored)_15%,transparent)] border-[color-mix(in_srgb,var(--c-errored)_45%,transparent)] text-[var(--c-errored)] shadow-sm'
                  : 'border-transparent text-[var(--c-errored)] opacity-85 hover:opacity-100 hover:bg-[color-mix(in_srgb,var(--c-errored)_8%,transparent)]'
              }`}
            >
              <AlertCircle size={13} />
              <span>{t('logViewer.errors', { defaultValue: 'Błędy' })}</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-[color-mix(in_srgb,var(--c-errored)_16%,transparent)] text-[var(--c-errored)] border border-[color-mix(in_srgb,var(--c-errored)_30%,transparent)] font-bold">
                {stats.error}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFilterLevel('warn')}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors flex items-center gap-1.5 border ${
                filterLevel === 'warn'
                  ? 'bg-[color-mix(in_srgb,var(--c-awaiting_permission)_15%,transparent)] border-[color-mix(in_srgb,var(--c-awaiting_permission)_45%,transparent)] text-[var(--c-awaiting_permission)] shadow-sm'
                  : 'border-transparent text-[var(--c-awaiting_permission)] opacity-85 hover:opacity-100 hover:bg-[color-mix(in_srgb,var(--c-awaiting_permission)_8%,transparent)]'
              }`}
            >
              <AlertTriangle size={13} />
              <span>{t('logViewer.warnings', { defaultValue: 'Ostrzeżenia' })}</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-[color-mix(in_srgb,var(--c-awaiting_permission)_16%,transparent)] text-[var(--c-awaiting_permission)] border border-[color-mix(in_srgb,var(--c-awaiting_permission)_30%,transparent)] font-bold">
                {stats.warn}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFilterLevel('info')}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors flex items-center gap-1.5 border ${
                filterLevel === 'info'
                  ? 'bg-[color-mix(in_srgb,var(--c-working)_15%,transparent)] border-[color-mix(in_srgb,var(--c-working)_45%,transparent)] text-[var(--c-working)] shadow-sm'
                  : 'border-transparent text-[var(--c-working)] opacity-85 hover:opacity-100 hover:bg-[color-mix(in_srgb,var(--c-working)_8%,transparent)]'
              }`}
            >
              <Info size={13} />
              <span>{t('logViewer.info', { defaultValue: 'Informacje' })}</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-[color-mix(in_srgb,var(--c-working)_16%,transparent)] text-[var(--c-working)] border border-[color-mix(in_srgb,var(--c-working)_30%,transparent)]">
                {stats.info}
              </span>
            </button>

            {onLoadBackendLogs && (
              <button
                type="button"
                onClick={() => setFilterLevel('backend')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors flex items-center gap-1.5 ml-1 border ${
                  filterLevel === 'backend'
                    ? 'bg-[color-mix(in_srgb,var(--c-processing)_15%,transparent)] border-[color-mix(in_srgb,var(--c-processing)_45%,transparent)] text-[var(--c-processing)] shadow-sm'
                    : 'border-transparent text-[var(--c-processing)] opacity-85 hover:opacity-100 hover:bg-[color-mix(in_srgb,var(--c-processing)_8%,transparent)]'
                }`}
                title={t('logViewer.backendTabTitle', { file: backendFileName, defaultValue: `Plik logu backendu (${backendFileName})` })}
              >
                <Server size={13} />
                <span>{backendTabLabel || t('logViewer.backendTab', { defaultValue: 'Plik Rust (Backend)' })}</span>
                {backendLogs.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-[color-mix(in_srgb,var(--c-processing)_16%,transparent)] text-[var(--c-processing)] border border-[color-mix(in_srgb,var(--c-processing)_30%,transparent)]">
                    {backendLogs.length}
                  </span>
                )}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5 flex-1 max-w-md justify-end">
            <div className="relative flex-1 max-w-xs">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--fg-dim)]"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('logViewer.searchPlaceholder', { defaultValue: 'Szukaj w logach...' })}
                className="w-full pl-8 pr-7 py-1 text-xs rounded-md bg-[var(--panel)] border border-[var(--border)] focus:border-[var(--accent)] text-[var(--fg)] outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--fg-dim)] hover:text-[var(--fg)]"
                >
                  <X size={12} />
                </button>
              )}
            </div>

            {filterLevel === 'backend' ? (
              <button
                type="button"
                onClick={loadBackendLogs}
                disabled={isLoadingBackend}
                className="p-1.5 rounded-md border border-[var(--border)] bg-[var(--panel)] text-[var(--fg-dim)] hover:text-[var(--fg)] disabled:opacity-50"
                title={t('logViewer.refreshTitle', { defaultValue: 'Odśwież plik logów' })}
              >
                <RefreshCw size={13} className={isLoadingBackend ? 'animate-spin' : ''} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => logger.clear()}
                className="p-1.5 rounded-md border border-[var(--border)] bg-[var(--panel)] text-[var(--fg-dim)] hover:text-red-400 hover:border-red-400/40 transition-colors"
                title={t('logViewer.clearTitle', { defaultValue: 'Wyczyść dziennik zdarzeń' })}
              >
                <Trash2 size={13} />
              </button>
            )}

            <label className="flex items-center gap-1.5 text-xs text-[var(--fg-dim)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoScroll}
                onChange={(e) => setAutoScroll(e.target.checked)}
                className="rounded border-[var(--border)] accent-[var(--accent)] text-xs"
              />
              <span>{t('logViewer.autoScroll', { defaultValue: 'Auto-scroll' })}</span>
            </label>
          </div>
        </div>

        <div
          ref={scrollRef}
          className="flex-1 p-3 overflow-y-auto code-font bg-[var(--bg-card)] space-y-1 select-text"
        >
          {filterLevel === 'backend' ? (
            isLoadingBackend ? (
              <div className="py-20 text-center text-[var(--fg-dim)]">
                <RefreshCw size={24} className="animate-spin mx-auto mb-2 opacity-50" />
                <p>{t('logViewer.loadingBackend', { file: backendFileName, defaultValue: `Ładowanie pliku ${backendFileName}...` })}</p>
              </div>
            ) : backendError ? (
              <div className="p-4 rounded-lg bg-[color-mix(in_srgb,var(--c-errored)_12%,transparent)] border border-[color-mix(in_srgb,var(--c-errored)_35%,transparent)] text-[var(--c-errored)] text-xs">
                <p className="font-semibold mb-1">{t('logViewer.backendError', { defaultValue: 'Błąd odczytu pliku logów backendu:' })}</p>
                <p>{backendError}</p>
              </div>
            ) : filteredBackendLogs.length === 0 ? (
              <div className="py-20 text-center text-[var(--fg-dim)]">
                <Server size={28} className="mx-auto mb-2 opacity-40" />
                <p>{t('logViewer.noBackendLogs', { file: backendFileName, defaultValue: `Brak wpisów w pliku ${backendFileName} spełniających kryteria.` })}</p>
              </div>
            ) : (
              <div className="space-y-0.5">
                {filteredBackendLogs.map((line, idx) => {
                  const isErr = line.includes('[ERROR]') || line.includes('Error:');
                  const isWarn = line.includes('[WARN]');
                  const isInfo = line.includes('[INFO]');
                  return (
                    <div
                      key={`backend_${idx}`}
                      className={`px-2 py-0.5 rounded leading-relaxed whitespace-pre-wrap break-all hover:bg-[var(--bg)] transition-colors ${
                        isErr
                          ? 'text-[var(--c-errored)] bg-[color-mix(in_srgb,var(--c-errored)_10%,transparent)]'
                          : isWarn
                          ? 'text-[var(--c-awaiting_permission)] bg-[color-mix(in_srgb,var(--c-awaiting_permission)_10%,transparent)]'
                          : isInfo
                          ? 'text-[var(--fg)]'
                          : 'text-[var(--fg-dim)]'
                      }`}
                    >
                      {line}
                    </div>
                  );
                })}
              </div>
            )
          ) : filteredLogs.length === 0 ? (
            <div className="py-20 text-center text-[var(--fg-dim)]">
              <ScrollText size={32} className="mx-auto mb-2 opacity-40" />
              <p className="text-sm font-medium">{t('logViewer.noLogsTitle', { defaultValue: 'Brak zdarzeń do wyświetlenia' })}</p>
              <p className="text-xs text-[var(--fg-dim)] mt-1">
                {searchQuery
                  ? t('logViewer.noLogsSearch', { defaultValue: 'Żaden wpis nie odpowiada kryteriom wyszukiwania.' })
                  : t('logViewer.noLogsEmpty', { defaultValue: 'Wszystkie operacje i błędy będą rejestrowane tutaj na bieżąco.' })}
              </p>
            </div>
          ) : (
            filteredLogs.map((log) => {
              const isExpanded = expandedIds.has(log.id);
              const hasDetails = log.details !== undefined && log.details !== null;

              return (
                <div
                  key={log.id}
                  className={`group px-2.5 py-1 rounded-md border transition-colors flex flex-col gap-1 text-[var(--fg)] hover:border-[var(--border)] hover:bg-[var(--bg)] ${
                    log.level === 'error'
                      ? 'bg-[color-mix(in_srgb,var(--c-errored)_10%,transparent)] border-[color-mix(in_srgb,var(--c-errored)_28%,transparent)]'
                      : log.level === 'warn'
                      ? 'bg-[color-mix(in_srgb,var(--c-awaiting_permission)_10%,transparent)] border-[color-mix(in_srgb,var(--c-awaiting_permission)_28%,transparent)]'
                      : 'border-transparent'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 flex-1 min-w-0">
                      {hasDetails ? (
                        <button
                          type="button"
                          onClick={() => toggleExpand(log.id)}
                          className="mt-0.5 text-[var(--fg-dim)] hover:text-[var(--fg)]"
                        >
                          {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                        </button>
                      ) : (
                        <div className="w-3.5" />
                      )}

                      <span
                        className={`text-[9.5px] px-1.5 py-0.2 rounded font-bold uppercase tracking-wider shrink-0 mt-0.5 border ${
                          log.level === 'error'
                            ? 'bg-[color-mix(in_srgb,var(--c-errored)_16%,transparent)] text-[var(--c-errored)] border-[color-mix(in_srgb,var(--c-errored)_35%,transparent)]'
                            : log.level === 'warn'
                            ? 'bg-[color-mix(in_srgb,var(--c-awaiting_permission)_16%,transparent)] text-[var(--c-awaiting_permission)] border-[color-mix(in_srgb,var(--c-awaiting_permission)_35%,transparent)]'
                            : log.level === 'info'
                            ? 'bg-[color-mix(in_srgb,var(--c-working)_16%,transparent)] text-[var(--c-working)] border-[color-mix(in_srgb,var(--c-working)_35%,transparent)]'
                            : 'bg-[var(--control-bg)] text-[var(--fg-dim)] border-[var(--border)]'
                        }`}
                      >
                        {log.level === 'error' ? 'ERR' : log.level.toUpperCase()}
                      </span>

                      <span className="text-[10.5px] text-[var(--fg-dim)] shrink-0 mt-0.5">
                        {log.timestamp}
                      </span>

                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-[var(--panel)] border border-[var(--border)] text-[var(--accent)] font-semibold shrink-0 mt-0.5">
                        [{log.source}]
                      </span>

                      <span className="leading-relaxed break-all select-text font-medium flex-1">
                        {log.message}
                      </span>
                    </div>

                    <CopyButton
                      text={() => logger.formatLogAsText(log)}
                      size={12}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded text-[var(--fg-dim)] hover:text-[var(--accent)] hover:bg-[var(--panel)] transition-all shrink-0 cursor-pointer"
                      title={t('logViewer.copyEntryTitle', { defaultValue: 'Kopiuj ten wpis do schowka' })}
                    />
                  </div>

                  {hasDetails && isExpanded && (
                    <div className="ml-6 p-2 rounded bg-[var(--control-bg)] border border-[var(--border)] text-[10.5px] text-[var(--fg)] whitespace-pre-wrap break-all overflow-x-auto">
                      {typeof log.details === 'string'
                        ? log.details
                        : JSON.stringify(log.details, null, 2)}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="px-5 py-2.5 bg-[var(--panel)] border-t border-[var(--border)] flex flex-wrap items-center justify-between text-xs text-[var(--fg-dim)] gap-2 shrink-0">
          <div className="flex items-center gap-2 truncate max-w-xl">
            <span className="text-[var(--fg-heading)] font-semibold">
              {t('logViewer.logPathLabel', { defaultValue: 'Ścieżka logów:' })}
            </span>
            <code className="px-1.5 py-0.5 rounded bg-[var(--bg)] border border-[var(--border)] text-[10.5px] text-[var(--accent)] truncate max-w-md transition-colors">
              {diagnostics?.log_dir || t('logViewer.loadingPath', { defaultValue: 'Ładowanie ścieżki...' })}
            </code>
            <CopyButton
              text={diagnostics?.log_dir || ''}
              disabled={!diagnostics?.log_dir}
              size={11}
              className="px-2 py-0.5 rounded bg-[var(--bg)] border border-[var(--border)] hover:border-[var(--accent)] text-[11px] text-[var(--fg-dim)] hover:text-[var(--fg)] flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
              title={t('logViewer.copyPathTitle', { defaultValue: 'Kopiuj pełną ścieżkę do folderu logów' })}
              label={t('logViewer.copy', { defaultValue: 'Kopiuj' })}
              copiedLabel={t('logViewer.copied', { defaultValue: 'Skopiowano!' })}
            />
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span>
              {t('logViewer.osLabel', { defaultValue: 'OS:' })}{' '}
              <strong className="text-[var(--fg)]">
                {diagnostics?.os || 'desktop'} ({diagnostics?.arch || 'x64'})
              </strong>
            </span>
            <span className="w-px h-3.5 bg-[var(--border)] shrink-0" aria-hidden="true" />
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1 rounded bg-[var(--bg)] border border-[var(--border)] hover:border-[var(--accent)] text-[var(--fg)] transition-colors font-medium"
            >
              {t('logViewer.close', { defaultValue: 'Zamknij' })}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
