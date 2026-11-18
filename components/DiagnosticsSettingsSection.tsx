import React, { useState } from 'react';
import { AlertTriangle, FolderOpen, RotateCcw, ScrollText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Modal } from './Modal.tsx';
import { SettingRow, SettingSection } from './SettingsLayout.tsx';

export interface DiagnosticsSettingsSectionProps {
  /** Callback to open the real-time event log viewer modal */
  onOpenLogViewer?: () => void;
  /** Callback to open the persistent application logs directory */
  onOpenLogsFolder?: () => unknown | Promise<unknown>;
  /** Callback invoked when the user resets application settings */
  onResetToDefaults?: () => unknown | Promise<unknown>;
  /** Optional tooltip shown next to the Log Viewer row label */
  logsTooltipText?: string;
  /** Optional custom description for the Log Viewer row */
  logsDescription?: string;
  /** Optional application display name shown in the environment description */
  appName?: string;
  /** Badge text describing the runtime/architecture (e.g. "Visiglot Desktop (Tauri 2 + Rust)") */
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
  const { t } = useTranslation();
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [isOpeningFolder, setIsOpeningFolder] = useState(false);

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

  const executeReset = async () => {
    if (!onResetToDefaults || isResetting) return;
    setIsResetting(true);
    try {
      await onResetToDefaults();
      setIsResetModalOpen(false);
    } finally {
      setIsResetting(false);
    }
  };

  const handleResetClick = () => {
    if (!onResetToDefaults) return;
    if (confirmReset) {
      setIsResetModalOpen(true);
      return;
    }
    void executeReset();
  };

  const hasLogsSection = Boolean(onOpenLogViewer || onOpenLogsFolder || extraLogRows);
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
                      defaultValue: 'Otwórz Log Viewer',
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
                      defaultValue: 'Otwórz Folder',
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
                  className="btn-secondary !text-red-400 hover:!border-red-400/50 flex items-center gap-1.5 text-xs py-1.5 px-3"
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

      <Modal
        isOpen={isResetModalOpen}
        onClose={() => {
          if (!isResetting) setIsResetModalOpen(false);
        }}
        title={t('diagnosticsSection.resetModalTitle', {
          defaultValue: 'Przywrócić ustawienia domyślne?',
        })}
        icon={<AlertTriangle size={18} className="text-red-400" />}
        maxWidth="max-w-md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={isResetting}
              onClick={() => setIsResetModalOpen(false)}
              className="btn-secondary text-xs py-1.5 px-3"
            >
              {t('common.cancel', { defaultValue: 'Anuluj' })}
            </button>
            <button
              type="button"
              disabled={isResetting}
              onClick={() => void executeReset()}
              className="btn-primary !bg-red-600 hover:!bg-red-500 text-xs py-1.5 px-3 flex items-center gap-1.5"
            >
              <RotateCcw size={13} />
              <span>
                {t('diagnosticsSection.resetDefaultsBtn', {
                  defaultValue: 'Przywróć domyślne',
                })}
              </span>
            </button>
          </div>
        }
      >
        <p className="text-xs text-[var(--fg-dim)] leading-relaxed">
          {t('diagnosticsSection.resetModalBody', {
            defaultValue:
              'Czy na pewno chcesz przywrócić wszystkie niezapisane lub domyślne ustawienia aplikacji do wartości początkowych?',
          })}
        </p>
      </Modal>
    </div>
  );
};
