import React, { useState } from 'react';
import { ExternalLink, Loader2, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SettingRow, SettingSection } from './SettingsLayout.tsx';

export interface AboutLinkItem {
  label: string;
  href: string;
  description?: string;
  icon?: React.ReactNode;
  /** Optional semantic version badge for this linked project/resource (e.g. "1.8.1") */
  version?: string;
  /** Optional license badge for this linked project/resource (e.g. "MIT") */
  license?: string;
}

export interface AboutSettingsSectionProps {
  /** Application display name */
  appName: string;
  /** Semantic version string (e.g. "1.4.2") */
  appVersion?: string;
  /** Optional subtitle under app name */
  subtitle?: string;
  /** Optional longer summary paragraph */
  description?: string;
  /** Optional brand logo node */
  logo?: React.ReactNode;
  /** Optional license string (e.g. "MIT") */
  license?: string;
  /** Optional author / publisher string */
  author?: string;
  /** Optional external links (docs, repository, issue tracker, shared libraries) */
  links?: AboutLinkItem[];
  /** Optional custom link opener (e.g. Tauri shell open) */
  onOpenLink?: (href: string, link: AboutLinkItem) => void;
  /** Optional callback to check for updates (e.g. Tauri updater) */
  onCheckUpdates?: () => unknown | Promise<unknown>;
  /** Optional status message shown next to/below update check */
  updateStatus?: string;
  /** Extra SettingRow nodes appended to the Application Info section */
  extraRows?: React.ReactNode;
  /** Extra SettingSection cards rendered below */
  extraSections?: React.ReactNode;
  /** Optional extra className */
  className?: string;
}

export const AboutSettingsSection: React.FC<AboutSettingsSectionProps> = ({
  appName,
  appVersion,
  subtitle,
  description,
  logo,
  license,
  author,
  links,
  onOpenLink,
  onCheckUpdates,
  updateStatus,
  extraRows,
  extraSections,
  className = '',
}) => {
  const { t } = useTranslation();
  const [isChecking, setIsChecking] = useState(false);

  const handleCheckUpdates = async () => {
    if (!onCheckUpdates || isChecking) return;
    setIsChecking(true);
    try {
      await onCheckUpdates();
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div className={`space-y-6 ${className}`.trim()}>
      <div className="flex items-start gap-3.5">
        {logo && (
          <div className="w-12 h-12 rounded-xl bg-[var(--control-bg)] border border-[var(--border)] flex items-center justify-center shrink-0">
            {logo}
          </div>
        )}
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-2xl font-bold text-[var(--fg-heading)] tracking-tight">
              {appName}
            </h2>
            {appVersion && (
              <span className="pill calm text-xs px-2 py-0.5 rounded font-mono font-medium">
                v{appVersion.replace(/^v/i, '')}
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--fg-dim)] mt-1">
            {subtitle ??
              t('aboutSection.subtitle', {
                defaultValue: 'Informacje o aplikacji, wersji oraz licencji.',
              })}
          </p>
          {description && (
            <p className="text-xs text-[var(--fg-dim)] mt-2 leading-relaxed max-w-2xl">
              {description}
            </p>
          )}
        </div>
      </div>

      <SettingSection
        title={t('aboutSection.infoSectionTitle', {
          defaultValue: 'Informacje o aplikacji',
        })}
      >
        {appVersion && (
          <SettingRow
            label={t('aboutSection.versionLabel', { defaultValue: 'Wersja' })}
            description={t('aboutSection.versionDesc', {
              defaultValue: 'Aktualnie zainstalowana wersja aplikacji',
            })}
            control={
              <span className="pill calm text-xs px-2.5 py-1 rounded font-mono font-medium">
                v{appVersion.replace(/^v/i, '')}
              </span>
            }
          />
        )}

        {onCheckUpdates && (
          <SettingRow
            label={t('aboutSection.updatesLabel', { defaultValue: 'Aktualizacje' })}
            description={
              updateStatus ??
              t('aboutSection.updatesDesc', {
                defaultValue: 'Sprawdź, czy dostępna jest nowsza wersja programu',
              })
            }
            control={
              <button
                type="button"
                disabled={isChecking}
                onClick={() => void handleCheckUpdates()}
                className="btn-secondary flex items-center gap-1.5 text-xs py-1.5 px-3"
              >
                {isChecking ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <RefreshCw size={13} />
                )}
                <span>
                  {isChecking
                    ? t('aboutSection.checkingUpdates', { defaultValue: 'Sprawdzanie...' })
                    : t('aboutSection.checkUpdatesBtn', {
                        defaultValue: 'Sprawdź aktualizacje',
                      })}
                </span>
              </button>
            }
          />
        )}

        {author && (
          <SettingRow
            label={t('aboutSection.authorLabel', { defaultValue: 'Autor' })}
            control={
              <span className="text-xs font-medium text-[var(--fg-heading)]">
                {author}
              </span>
            }
          />
        )}

        {license && (
          <SettingRow
            label={t('aboutSection.licenseLabel', { defaultValue: 'Licencja' })}
            control={
              <span className="pill calm text-xs px-2.5 py-1 rounded font-mono font-medium">
                {license}
              </span>
            }
          />
        )}

        {extraRows}
      </SettingSection>

      {links && links.length > 0 && (
        <SettingSection
          title={t('aboutSection.linksSectionTitle', { defaultValue: 'Zasoby i linki' })}
        >
          {links.map((link) => (
            <SettingRow
              key={link.href}
              label={link.label}
              badge={
                link.version || link.license ? (
                  <span className="inline-flex items-center gap-1.5 flex-wrap">
                    {link.version && (
                      <span
                        title={t('aboutSection.versionLabel', { defaultValue: 'Wersja' })}
                        className="pill calm text-[10.5px] px-1.5 py-0.5 rounded font-mono font-medium"
                      >
                        v{link.version.replace(/^v/i, '')}
                      </span>
                    )}
                    {link.license && (
                      <span
                        title={t('aboutSection.licenseLabel', { defaultValue: 'Licencja' })}
                        className="pill calm text-[10.5px] px-1.5 py-0.5 rounded font-mono font-medium"
                      >
                        {link.license}
                      </span>
                    )}
                  </span>
                ) : undefined
              }
              description={link.description}
              control={
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={
                    onOpenLink
                      ? (e) => {
                          e.preventDefault();
                          onOpenLink(link.href, link);
                        }
                      : undefined
                  }
                  className="btn-secondary inline-flex items-center gap-1.5 text-xs py-1.5 px-3 no-underline"
                >
                  {link.icon}
                  <span>{t('aboutSection.openLink', { defaultValue: 'Otwórz' })}</span>
                  <ExternalLink size={12} />
                </a>
              }
            />
          ))}
        </SettingSection>
      )}

      {extraSections}
    </div>
  );
};
