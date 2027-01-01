import React, { useState } from 'react';
import { Check, ClipboardCopy, FolderOpen, RotateCcw, ScrollText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ConfirmModal } from './ConfirmModal.tsx';
import { SettingRow, SettingSection } from './SettingsLayout.tsx';
import { logger } from '../services/logger.ts';
import type { SystemDiagnostics } from '../types/index.ts';
import { writeTextToClipboard } from '../utils/clipboard.ts';
import { formatDiagnosticReport } from '../utils/diagnosticsReport.ts';

export interface DiagnosticsSettingsSectionProps {
  /** Callback to open the real-time event log viewer modal */
  onOpenLogViewer?: () => void;
  /** Callback to open the persistent application logs directory */
  onOpenLogsFolder?: () => unknown | Promise<unknown>;
  /** Callback invoked when the user resets application settings */
  onResetToDefaults?: () => unknown | Promise<unknown>;
  /** Optional loader for system diagnostics used when copying the diagnostic report */
  onLoadDiagnostics?: () => SystemDiagnostics | null | Promise<SystemDiagnostics | null>;
  /** Optional static system diagnostics snapshot */
  diagnostics?: SystemDiagnostics | null;
  /** Optional application version included in copied diagnostic reports */
  appVersion?: string;
  /** Show the "Copy diagnostic report" row inside the Logs section (default: true when any logs/diagnostics handler is provided) */
  showCopyReport?: boolean;
  /** Optional tooltip shown next to the Log Viewer row label */
  logsTooltipText?: string;
  /** Optional custom description for the Log Viewer row */
  logsDescription?: string;
  /** Optional application display name shown in the environment description */
  appName?: string;
  /** Badge text describing the runtime/architecture (e.g. "MyApp Desktop (Tauri 2 + Rust)") */
  environmentLabel?: string;
  /** Optional custom description for the environment row */
  environmentDescription?: string;
  /** Whether to show a confirmation modal before calling onResetToDefaults (default: true) */
  confirmReset?: boolean;
  /** Optional title override for the section header */
  title?: string;
  /** Optional subtitle override for the section header */
  subtitle?: string;
  /** Extra SettingRow elements appended to the Logs section */
  extraLogRows?: React.ReactNode;
  /** Extra SettingRow elements appended to the Maintenance section */
  extraMaintenanceRows?: React.ReactNode;
  /** Extra SettingSection cards rendered below Maintenance */
  extraSections?: React.ReactNode;
  /** Optional className applied to the outer container */
  className?: string;
}

export const DiagnosticsSettingsSection: React.FC<DiagnosticsSettingsSectionProps> = ({
  onOpenLogViewer,
  onOpenLogsFolder,
  onResetToDefaults,
  onLoadDiagnostics,
  diagnostics,
  appVersion,
  showCopyReport,
  logsTooltipText,
  logsDescription,
  appName,
  environmentLabel,
  environmentDescription,
  confirmReset = true,
  title,
  subtitle,
  extraLogRows,
  extraMaintenanceRows,
  extraSections,
  className = '',
}) => {
  const { t, i18n } = useTranslation();
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [isOpeningFolder, setIsOpeningFolder] = useState(false);
  const [isCopyingReport, setIsCopyingReport] = useState(false);
  const [reportCopied, setReportCopied] = useState(false);

  const resolvedTitle =
    title ?? t('diagnosticsSection.title', { defaultValue: 'Diagnostyka i Logi' });
  const resolvedSubtitle =
    subtitle ??
    t('diagnosticsSection.subtitle', {
      defaultValue:
        'Dziennik zdarzeń w czasie rzeczywistym, diagnostyka systemu oraz narzędzia konserwacji.',
    });

  const resolvedLogsDesc =
    logsDescription ??
    t('diagnosticsSection.logViewerDesc', {
      defaultValue: 'Przeglądaj szczegółowe logi operacji aplikacji, błędów i połączeń API',
    });

  const resolvedEnvironmentDesc =
    environmentDescription ??
    (appName
      ? t('diagnosticsSection.environmentDescWithApp', {
          appName,
          defaultValue: 'Architektura aplikacji {{appName}}',
        })
      : t('diagnosticsSection.environmentDesc', {
          defaultValue: 'Środowisko uruchomieniowe aplikacji desktopowej',
        }));

  const resolvedEnvironmentBadge =
    environmentLabel ??
    (appName ? `${appName} (Tauri 2 + Rust)` : 'Tauri 2 + Rust');

  const handleOpenFolder = async () => {
    if (!onOpenLogsFolder || isOpeningFolder) return;
    setIsOpeningFolder(true);
    try {
      await onOpenLogsFolder();
    } finally {
      setIsOpeningFolder(false);
    }
  };

  const handleCopyReport = async () => {
    if (isCopyingReport) return;
    setIsCopyingReport(true);
    try {
      let resolvedDiag = diagnostics ?? null;
      if (!resolvedDiag && onLoadDiagnostics) {
        try {
          resolvedDiag = await onLoadDiagnostics();
        } catch {
          resolvedDiag = null;
        }
      }
      const reportText = formatDiagnosticReport({
        appName: appName ?? 'Application',
        appVersion,
        environmentLabel: resolvedEnvironmentBadge,
        diagnostics: resolvedDiag,
        logs: logger.getLogs(),
        locale: i18n.language,
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
      });
      const ok = await writeTextToClipboard(reportText);
      if (ok) {
        setReportCopied(true);
        setTimeout(() => setReportCopied(false), 2500);
      }
    } finally {
      setIsCopyingReport(false);
    }
  };

  const handleResetClick = () => {
    if (!onResetToDefaults) return;
    if (confirmReset) {
      setIsResetModalOpen(true);
      return;
    }
    void onResetToDefaults();
  };

  const shouldRenderCopyReport =
    showCopyReport ?? Boolean(onOpenLogViewer || onOpenLogsFolder || onLoadDiagnostics || diagnostics);
  const hasLogsSection = Boolean(
    onOpenLogViewer || onOpenLogsFolder || shouldRenderCopyReport || extraLogRows
  );
  const hasMaintenanceSection = Boolean(
    onResetToDefaults || environmentLabel || appName || extraMaintenanceRows
  );

  return (
    <div className={`space-y-6 ${className}`.trim()}>
      <div>
        <h2 className="text-2xl font-bold text-[var(--fg-heading)] tracking-tight">
          {resolvedTitle}
        </h2>
        <p className="text-xs text-[var(--fg-dim)] mt-1">{resolvedSubtitle}</p>
      </div>

      {hasLogsSection && (
        <SettingSection
          title={t('diagnosticsSection.logsSectionTitle', {
            defaultValue: 'Dziennik zdarzeń i Logi',
          })}
        >
          {onOpenLogViewer && (
            <SettingRow
              label={t('diagnosticsSection.logViewerLabel', {
                defaultValue: 'Podgląd Dziennika Zdarzeń (Log Viewer)',
              })}
              description={resolvedLogsDesc}
              tooltipText={logsTooltipText}
              control={
                <button
                  type="button"
                  onClick={onOpenLogViewer}
                  className="btn-primary flex items-center gap-1.5 text-xs py-1.5 px-3"
                >
                  <ScrollText size={14} />
                  <span>
                    {t('diagnosticsSection.openLogViewer', {
                      defaultValue: 'Otwórz dziennik',
                    })}
                  </span>
                </button>
              }
            />
          )}

          {onOpenLogsFolder && (
            <SettingRow
              label={t('diagnosticsSection.logsFolderLabel', {
                defaultValue: 'Katalog plików logów',
              })}
              description={t('diagnosticsSection.logsFolderDesc', {
                defaultValue: 'Otwórz folder na dysku z trwałymi plikami dziennika aplikacji',
              })}
              control={
                <button
                  type="button"
                  disabled={isOpeningFolder}
                  onClick={() => void handleOpenFolder()}
                  className="btn-secondary flex items-center gap-1.5 text-xs py-1.5 px-3"
                >
                  <FolderOpen size={14} />
                  <span>
                    {t('diagnosticsSection.openFolder', {
                      defaultValue: 'Otwórz folder',
                    })}
                  </span>
                </button>
              }
            />
          )}

          {shouldRenderCopyReport && (
            <SettingRow
              label={t('diagnosticsSection.copyReportLabel', {
                defaultValue: 'Raport diagnostyczny',
              })}
              description={t('diagnosticsSection.copyReportDesc', {
                defaultValue:
                  'Skopiuj wersję aplikacji, dane systemu i ostatnie błędy do schowka (do zgłoszeń błędów)',
              })}
              control={
                <button
                  type="button"
                  disabled={isCopyingReport}
                  onClick={() => void handleCopyReport()}
                  className="btn-secondary flex items-center gap-1.5 text-xs py-1.5 px-3"
                >
                  {reportCopied ? (
                    <Check size={14} className="text-emerald-400" />
                  ) : (
                    <ClipboardCopy size={14} />
                  )}
                  <span>
                    {reportCopied
                      ? t('diagnosticsSection.reportCopied', {
                          defaultValue: 'Skopiowano raport!',
                        })
                      : t('diagnosticsSection.copyReportBtn', {
                          defaultValue: 'Kopiuj raport',
                        })}
                  </span>
                </button>
              }
            />
          )}

          {extraLogRows}
        </SettingSection>
      )}

      {hasMaintenanceSection && (
        <SettingSection
          title={t('diagnosticsSection.maintenanceSectionTitle', {
            defaultValue: 'Konserwacja aplikacji',
          })}
        >
          {onResetToDefaults && (
            <SettingRow
              label={t('diagnosticsSection.resetFactoryLabel', {
                defaultValue: 'Przywróć ustawienia fabryczne',
              })}
              description={t('diagnosticsSection.resetFactoryDesc', {
                defaultValue: 'Resetuje konfigurację programu do wartości początkowych',
              })}
              control={
                <button
                  type="button"
                  onClick={handleResetClick}
                  className="btn-secondary flex items-center gap-1.5 text-xs py-1.5 px-3"
                  style={{
                    color: 'color-mix(in srgb, var(--c-errored) 68%, var(--fg-heading))',
                    borderColor: 'color-mix(in srgb, var(--c-errored) 55%, transparent)',
                    backgroundColor: 'color-mix(in srgb, var(--c-errored) 10%, transparent)',
                  }}
                >
                  <RotateCcw size={13} />
                  <span>
                    {t('diagnosticsSection.resetDefaultsBtn', {
                      defaultValue: 'Przywróć domyślne',
                    })}
                  </span>
                </button>
              }
            />
          )}

          {(environmentLabel || appName) && (
            <SettingRow
              label={t('diagnosticsSection.environmentLabel', {
                defaultValue: 'Środowisko i Wersja',
              })}
              description={resolvedEnvironmentDesc}
              control={
                <span className="pill calm text-xs px-2.5 py-1 rounded font-mono font-medium">
                  {resolvedEnvironmentBadge}
                </span>
              }
            />
          )}

          {extraMaintenanceRows}
        </SettingSection>
      )}

      {extraSections}

      <ConfirmModal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        onConfirm={() => onResetToDefaults?.()}
        variant="danger"
        title={t('diagnosticsSection.resetModalTitle', {
          defaultValue: 'Przywrócić ustawienia domyślne?',
        })}
        description={t('diagnosticsSection.resetModalBody', {
          defaultValue:
            'Czy na pewno chcesz przywrócić wszystkie ustawienia aplikacji do wartości początkowych?',
        })}
        confirmLabel={t('diagnosticsSection.resetDefaultsBtn', {
          defaultValue: 'Przywróć domyślne',
        })}
        confirmIcon={<RotateCcw size={13} />}
      />
    </div>
  );
};
