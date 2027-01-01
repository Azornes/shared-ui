import React, { useMemo, useState } from 'react';
import { ArrowUpCircle, CheckCircle2, ExternalLink, Loader2, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SettingRow, SettingSection } from './SettingsLayout.tsx';
import {
  formatVersionTag,
  isResourceVersionCheckable,
  type ResourceVersionCheckConfig,
  type ResourceVersionCheckTarget,
  type ResourceVersionChecker,
  type ResourceVersionStatus,
} from '../utils/versionCheck.ts';
import {
  useResourceVersionChecks,
  type ResourceVersionState,
} from '../hooks/useResourceVersionChecks.ts';

export interface AboutLinkItem {
  label: string;
  href: string;
  description?: string;
  icon?: React.ReactNode;
  /** Optional semantic version badge for this linked project/resource (e.g. "1.8.1") */
  version?: string;
  /** Optional license badge for this linked project/resource (e.g. "MIT") */
  license?: string;
  /**
   * Optional remote version check configuration for this resource.
   * Pass `true` to auto-check via GitHub Releases/Tags derived from `href`,
   * an object with `rawManifestUrls` / `githubRepo` / `fallbackCheck` for CMR-style manifest checking,
   * or `false` to opt this link out when `enableResourceVersionCheck` is enabled.
   */
  versionCheck?: boolean | ResourceVersionCheckConfig;
  /** Mark this link as the main application repository to mirror its live status on the app header/version row */
  isPrimaryApp?: boolean;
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
  /**
   * When true, automatically checks remote versions for all versioned links in `links`
   * using CMR-style multi-source fallback, 6h success caching, and 5m failure retry.
   */
  enableResourceVersionCheck?: boolean;
  /** Auto-trigger resource version checks on mount when enabled (default: true) */
  autoCheckOnMount?: boolean;
  /** Optional custom version checker instance (useful for tests or custom fetchers) */
  versionChecker?: ResourceVersionChecker;
  /** Extra SettingRow nodes appended to the Application Info section */
  extraRows?: React.ReactNode;
  /** Extra SettingSection cards rendered below */
  extraSections?: React.ReactNode;
  /** Optional flag to hide the duplicate version pill inside the Version row (default: true) */
  showVersionBadgeInRow?: boolean;
  /** Optional extra className */
  className?: string;
}

function getVersionPillStyle(status?: ResourceVersionStatus): React.CSSProperties | undefined {
  if (status === 'current') {
    return {
      color: 'var(--c-new)',
      borderColor: 'color-mix(in srgb, var(--c-new) 38%, transparent)',
      backgroundColor: 'color-mix(in srgb, var(--c-new) 10%, transparent)',
    };
  }
  if (status === 'update_available') {
    return {
      color: 'var(--c-errored)',
      borderColor: 'color-mix(in srgb, var(--c-errored) 42%, transparent)',
      backgroundColor: 'color-mix(in srgb, var(--c-errored) 10%, transparent)',
    };
  }
  return undefined;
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
  enableResourceVersionCheck = false,
  autoCheckOnMount = true,
  versionChecker,
  extraRows,
  extraSections,
  showVersionBadgeInRow = true,
  className = '',
}) => {
  const { t } = useTranslation();
  const [isCheckingCustom, setIsCheckingCustom] = useState(false);

  const checkTargets = useMemo<ResourceVersionCheckTarget[]>(() => {
    if (!links || links.length === 0) return [];
    const list: ResourceVersionCheckTarget[] = [];
    for (const link of links) {
      const explicitOptIn = link.versionCheck !== undefined && link.versionCheck !== false;
      const shouldCheck = enableResourceVersionCheck
        ? link.versionCheck !== false
        : explicitOptIn;
      if (!shouldCheck || !isResourceVersionCheckable(link.href, link.version, link.versionCheck)) {
        continue;
      }
      list.push({
        key: link.href,
        label: link.label,
        href: link.href,
        currentVersion: link.version || '',
        config: typeof link.versionCheck === 'object' ? link.versionCheck : undefined,
      });
    }
    return list;
  }, [links, enableResourceVersionCheck]);

  const checkableKeySet = useMemo(() => new Set(checkTargets.map((item) => item.key)), [checkTargets]);
  const hasResourceChecks = checkTargets.length > 0;

  const {
    states: versionStates,
    isCheckingAny,
    summary,
    checkAll,
    checkOne,
  } = useResourceVersionChecks({
    targets: checkTargets,
    enabled: hasResourceChecks,
    autoCheck: autoCheckOnMount,
    checker: versionChecker,
  });

  const primaryAppLink = useMemo(() => {
    if (!links || !hasResourceChecks) return undefined;
    return links.find((link) => link.isPrimaryApp && checkableKeySet.has(link.href));
  }, [links, hasResourceChecks, checkableKeySet]);

  const primaryAppState: ResourceVersionState | undefined = primaryAppLink
    ? versionStates[primaryAppLink.href]
    : undefined;

  const isChecking = isCheckingCustom || isCheckingAny;

  const handleCheckUpdates = async () => {
    if (isChecking) return;
    setIsCheckingCustom(true);
    try {
      await Promise.all([
        hasResourceChecks ? checkAll(true) : Promise.resolve(),
        onCheckUpdates ? Promise.resolve(onCheckUpdates()) : Promise.resolve(),
      ]);
    } finally {
      setIsCheckingCustom(false);
    }
  };

  const resolvedUpdateStatus = useMemo(() => {
    if (updateStatus) return updateStatus;
    if (!hasResourceChecks) {
      return t('aboutSection.updatesDesc', {
        defaultValue: 'Sprawdź, czy dostępna jest nowsza wersja programu',
      });
    }
    if (summary.checking > 0) {
      return t('aboutSection.checkingResourcesSummary', {
        count: summary.total,
        defaultValue: 'Sprawdzanie wersji dla {{count}} zasobów...',
      });
    }
    if (summary.updatesAvailable > 0) {
      return t('aboutSection.updatesAvailableSummary', {
        count: summary.updatesAvailable,
        total: summary.total,
        defaultValue: 'Dostępna aktualizacja dla {{count}} z {{total}} zasobów',
      });
    }
    if (summary.upToDate === summary.total && summary.total > 0) {
      return t('aboutSection.allUpToDateSummary', {
        count: summary.upToDate,
        total: summary.total,
        defaultValue: 'Wszystkie zasoby są aktualne ({{count}}/{{total}})',
      });
    }
    const checkedCount = summary.upToDate + summary.updatesAvailable + summary.unavailable;
    if (checkedCount > 0 && summary.unavailable > 0) {
      return t('aboutSection.someUnavailableSummary', {
        checked: checkedCount,
        total: summary.total,
        unavailable: summary.unavailable,
        defaultValue: 'Sprawdzono {{checked}}/{{total}} zasobów ({{unavailable}} niedostępnych)',
      });
    }
    return t('aboutSection.updatesDesc', {
      defaultValue: 'Sprawdź, czy dostępna jest nowsza wersja programu',
    });
  }, [updateStatus, hasResourceChecks, summary, t]);

  const renderRemoteStatusBadge = (
    state: ResourceVersionState | undefined,
    link?: AboutLinkItem
  ) => {
    if (!state || state.status === 'idle') return null;

    if (state.status === 'checking') {
      return (
        <span
          data-testid="about-resource-version-status"
          data-status="checking"
          className="inline-flex items-center gap-1 text-[10.5px] font-mono text-[var(--fg-dim)]"
        >
          <Loader2 size={10} className="animate-spin shrink-0" />
          <span>{t('aboutSection.versionChecking', { defaultValue: '(najnowsza: sprawdzanie…)' })}</span>
        </span>
      );
    }

    if (state.status === 'current' && state.latestVersion) {
      const latestTag = formatVersionTag(state.latestVersion);
      return (
        <span
          data-testid="about-resource-version-status"
          data-status="current"
          title={t('aboutSection.versionUpToDateTooltip', {
            version: latestTag,
            defaultValue: 'Wersja aktualna (najnowsza: {{version}})',
          })}
          className="inline-flex items-center gap-1 text-[10.5px] font-mono"
          style={{ color: 'var(--c-new)' }}
        >
          <CheckCircle2 size={11} className="shrink-0" />
          <bdi dir="ltr">
            {t('aboutSection.versionUpToDate', {
              version: latestTag,
              defaultValue: '(najnowsza: {{version}})',
            })}
          </bdi>
        </span>
      );
    }

    if (state.status === 'update_available' && state.latestVersion) {
      const latestTag = formatVersionTag(state.latestVersion);
      const targetUrl = state.releaseUrl || link?.href || '#';
      const tooltip = t('aboutSection.versionUpdateTooltip', {
        version: latestTag,
        defaultValue: 'Dostępna jest nowsza wersja ({{version}}) na GitHub',
      });
      return (
        <a
          data-testid="about-resource-version-status"
          data-status="update_available"
          href={targetUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={tooltip}
          aria-label={link ? `${link.label}: ${tooltip}` : tooltip}
          onClick={
            onOpenLink && link
              ? (e) => {
                  e.preventDefault();
                  onOpenLink(targetUrl, link);
                }
              : undefined
          }
          className="inline-flex items-center gap-1 text-[10.5px] font-mono font-semibold px-1.5 py-0.5 rounded border no-underline hover:underline"
          style={{
            color: 'var(--c-errored)',
            borderColor: 'color-mix(in srgb, var(--c-errored) 40%, transparent)',
            backgroundColor: 'color-mix(in srgb, var(--c-errored) 10%, transparent)',
          }}
        >
          <ArrowUpCircle size={11} className="shrink-0" />
          <span>
            {t('aboutSection.versionUpdateAvailable', {
              version: latestTag,
              defaultValue: '(dostępna: {{version}})',
            })}
          </span>
        </a>
      );
    }

    return (
      <span
        data-testid="about-resource-version-status"
        data-status="unavailable"
        title={t('aboutSection.versionUnavailableTooltip', {
          defaultValue:
            'Nie udało się pobrać najnowszej wersji (brak sieci, limit API lub prywatne repozytorium)',
        })}
        className="inline-flex items-center gap-1 text-[10.5px] font-mono text-[var(--fg-dim)] opacity-80"
      >
        <span>
          {t('aboutSection.versionUnavailable', { defaultValue: '(najnowsza: niedostępna)' })}
        </span>
      </span>
    );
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
              <span
                className="pill calm text-xs px-2 py-0.5 rounded font-mono font-medium"
                style={getVersionPillStyle(primaryAppState?.status)}
              >
                {formatVersionTag(appVersion)}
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
              <div className="inline-flex items-center gap-2 flex-wrap justify-end">
                {!showVersionBadgeInRow && (
                  <span className="text-xs font-mono font-semibold text-[var(--fg-heading)]">
                    <bdi dir="ltr">{formatVersionTag(appVersion)}</bdi>
                  </span>
                )}
                {primaryAppState && renderRemoteStatusBadge(primaryAppState, primaryAppLink)}
                {showVersionBadgeInRow && (
                  <span
                    className="pill calm text-xs px-2.5 py-1 rounded font-mono font-medium"
                    style={getVersionPillStyle(primaryAppState?.status)}
                  >
                    {formatVersionTag(appVersion)}
                  </span>
                )}
              </div>
            }
          />
        )}

        {(onCheckUpdates || hasResourceChecks) && (
          <SettingRow
            label={t('aboutSection.updatesLabel', { defaultValue: 'Aktualizacje' })}
            description={
              <span data-testid="about-updates-summary" aria-live="polite">
                {resolvedUpdateStatus}
              </span>
            }
            control={
              <button
                type="button"
                data-testid="about-check-updates-btn"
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
          {links.map((link) => {
            const isCheckable = checkableKeySet.has(link.href);
            const linkVersionState = isCheckable ? versionStates[link.href] : undefined;
            const isLinkChecking = linkVersionState?.status === 'checking';
            const checkSingleLabel = t('aboutSection.checkSingleResourceBtn', {
              defaultValue: 'Sprawdź wersję',
            });

            return (
              <SettingRow
                key={link.href}
                label={link.label}
                badge={
                  link.version || link.license || linkVersionState ? (
                    <span className="inline-flex items-center gap-1.5 flex-wrap">
                      {link.version && (
                        <span
                          title={t('aboutSection.versionLabel', { defaultValue: 'Wersja' })}
                          className="pill calm text-[10.5px] px-1.5 py-0.5 rounded font-mono font-medium"
                          style={getVersionPillStyle(linkVersionState?.status)}
                        >
                          {formatVersionTag(link.version)}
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
                      {renderRemoteStatusBadge(linkVersionState, link)}
                    </span>
                  ) : undefined
                }
                description={link.description}
                control={
                  <div className="inline-flex items-center gap-1.5">
                    {isCheckable && (
                      <button
                        type="button"
                        data-testid="about-check-single-btn"
                        disabled={isLinkChecking}
                        title={`${checkSingleLabel}: ${link.label}`}
                        aria-label={`${checkSingleLabel}: ${link.label}`}
                        onClick={() => void checkOne(link.href, true)}
                        className="btn-secondary inline-flex items-center justify-center p-1.5 text-xs"
                      >
                        {isLinkChecking ? (
                          <Loader2 size={12} className="animate-spin" />
                        ) : (
                          <RefreshCw size={12} />
                        )}
                      </button>
                    )}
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
                  </div>
                }
              />
            );
          })}
        </SettingSection>
      )}

      {extraSections}
    </div>
  );
};
