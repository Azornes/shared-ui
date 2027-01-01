import React, { useMemo } from 'react';
import { AlertTriangle, Lightbulb, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { HotkeyRecorder } from './HotkeyRecorder.tsx';
import { SettingRow, SettingSection } from './SettingsLayout.tsx';
import { findDuplicateShortcuts } from '../utils/shortcutHelper.ts';

export interface HotkeyBindingItem {
  /** Unique identifier used for duplicate detection and React keys */
  id: string;
  /** Human-readable action name */
  label: string;
  /** Optional description rendered under the label */
  description?: string;
  /** Optional tooltip text shown in HelpTip */
  tooltipText?: string;
  /** Current shortcut value (e.g. "Control+Alt+Q") */
  value: string;
  /** Optional default shortcut value for per-row reset button */
  defaultValue?: string;
  /** Callback fired when shortcut changes */
  onChange: (nextShortcut: string) => void;
  /** Disable editing this binding */
  disabled?: boolean;
}

export interface HotkeyBindingGroup {
  /** Group section heading */
  title: string;
  /** Optional helper description for the group */
  description?: string;
  /** Bindings belonging to this section */
  items: HotkeyBindingItem[];
}

export interface HotkeysSettingsSectionProps {
  /** Flat list of hotkey bindings (used when groups is not provided) */
  bindings?: HotkeyBindingItem[];
  /** Optional multiple grouped sections of hotkey bindings */
  groups?: HotkeyBindingGroup[];
  /** Section heading when using flat `bindings` */
  sectionTitle?: string;
  /** Optional top-level title override */
  title?: string;
  /** Optional top-level subtitle override */
  subtitle?: string;
  /** Show the interactive recording tip banner (default: true) */
  showTip?: boolean;
  /** Optional override for tip banner heading */
  tipTitle?: string;
  /** Optional override for tip banner body */
  tipDescription?: React.ReactNode;
  /** Automatically warn when two bindings share the same canonical shortcut (default: true) */
  detectDuplicates?: boolean;
  /** Optional handler to restore all shortcuts to defaults */
  onResetAll?: () => void;
  /** Optional override for the reset-all button label */
  resetAllLabel?: string;
  /** Extra SettingSection cards rendered below the hotkey sections */
  extraSections?: React.ReactNode;
  /** Optional width classes applied to all HotkeyRecorder controls for vertical alignment */
  recorderWidthClassName?: string;
  /** Optional extra className */
  className?: string;
}

export const HotkeysSettingsSection: React.FC<HotkeysSettingsSectionProps> = ({
  bindings,
  groups,
  sectionTitle,
  title,
  subtitle,
  showTip = true,
  tipTitle,
  tipDescription,
  detectDuplicates = true,
  onResetAll,
  resetAllLabel,
  extraSections,
  recorderWidthClassName = 'w-[16.5rem] max-w-full',
  className = '',
}) => {
  const { t } = useTranslation();

  const resolvedGroups = useMemo<HotkeyBindingGroup[]>(() => {
    if (groups && groups.length > 0) return groups;
    if (bindings && bindings.length > 0) {
      return [
        {
          title:
            sectionTitle ??
            t('hotkeysSection.defaultGroupTitle', {
              defaultValue: 'Globalne skróty klawiszowe',
            }),
          items: bindings,
        },
      ];
    }
    return [];
  }, [bindings, groups, sectionTitle, t]);

  const allItems = useMemo(
    () => resolvedGroups.flatMap((group) => group.items),
    [resolvedGroups]
  );

  const labelById = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of allItems) {
      map.set(item.id, item.label);
    }
    return map;
  }, [allItems]);

  const duplicateMap = useMemo(() => {
    if (!detectDuplicates) return {};
    return findDuplicateShortcuts(
      allItems.map((item) => ({ id: item.id, shortcut: item.value }))
    );
  }, [allItems, detectDuplicates]);

  const duplicateCount = Object.keys(duplicateMap).length;

  const canAutoReset =
    Boolean(onResetAll) || allItems.some((item) => item.defaultValue !== undefined);

  const handleResetAll = () => {
    if (onResetAll) {
      onResetAll();
      return;
    }
    for (const item of allItems) {
      if (item.defaultValue !== undefined && item.value !== item.defaultValue) {
        item.onChange(item.defaultValue);
      }
    }
  };

  return (
    <div className={`space-y-6 ${className}`.trim()}>
      <div>
        <h2 className="text-2xl font-bold text-[var(--fg-heading)] tracking-tight">
          {title ?? t('hotkeysSection.title', { defaultValue: 'Skróty klawiszowe' })}
        </h2>
        <p className="text-xs text-[var(--fg-dim)] mt-1">
          {subtitle ??
            t('hotkeysSection.subtitle', {
              defaultValue:
                'Konfiguruj kombinacje klawiszy sterujące funkcjami aplikacji.',
            })}
        </p>
      </div>

      {showTip && (
        <div className="p-3 bg-[var(--control-bg)]/40 border border-[var(--border)] rounded-xl flex items-start gap-2.5 text-xs text-[var(--fg-dim)]">
          <Lightbulb size={16} className="text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-semibold text-[var(--fg-heading)]">
              {tipTitle ??
                t('hotkeysSection.tipTitle', {
                  defaultValue: 'Interaktywne nagrywanie skrótu:',
                })}
            </span>
            <div>
              {tipDescription ?? (
                <p>
                  {t('hotkeysSection.tipBody', {
                    defaultValue:
                      'Kliknij dowolny skrót poniżej, aby włączyć nasłuchiwanie i wcisnąć wybraną kombinację (np. Ctrl+Alt+Q lub klawisz funkcyjny F2). Esc anuluje nasłuchiwanie, a Backspace czyści skrót.',
                  })}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {duplicateCount > 0 && (
        <div
          role="alert"
          className="p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 flex items-start gap-2.5 text-xs text-amber-300"
        >
          <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-400" />
          <span>
            {t('hotkeysSection.duplicateBanner', {
              defaultValue:
                'Wykryto zduplikowane skróty klawiszowe. Przypisz unikalne kombinacje, aby uniknąć konfliktów akcji.',
            })}
          </span>
        </div>
      )}

      {resolvedGroups.map((group, groupIndex) => {
        const isLastGroup = groupIndex === resolvedGroups.length - 1;
        return (
          <SettingSection
            key={group.title}
            title={group.title}
            description={group.description}
          >
            {group.items.map((item) => {
              const collidingIds = duplicateMap[item.id] ?? [];
              const collidingNames = collidingIds
                .map((id) => labelById.get(id) ?? id)
                .join(', ');

              return (
                <SettingRow
                  key={item.id}
                  label={item.label}
                  description={item.description}
                  tooltipText={item.tooltipText}
                  control={
                    <div className="flex flex-col items-end gap-1.5">
                      <HotkeyRecorder
                        value={item.value}
                        defaultValue={item.defaultValue}
                        label={item.label}
                        disabled={item.disabled}
                        widthClassName={recorderWidthClassName}
                        onChange={item.onChange}
                      />
                      {collidingIds.length > 0 && (
                        <span className="inline-flex items-center justify-end gap-1 text-[11px] text-amber-400 max-w-[16.5rem] text-end">
                          <AlertTriangle size={12} className="shrink-0" />
                          <span>
                            {t('hotkeysSection.duplicateRowWarning', {
                              other: collidingNames,
                              defaultValue: 'Konflikt ze skrótem: {{other}}',
                            })}
                          </span>
                        </span>
                      )}
                    </div>
                  }
                />
              );
            })}

            {isLastGroup && canAutoReset && (
              <div className="px-4 py-3 flex justify-end">
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="flex items-center justify-center gap-1.5 min-w-[16.5rem] px-3 py-1.5 rounded-lg border border-[var(--border-strong)] text-xs text-[var(--fg)] hover:text-[var(--accent)] hover:border-[var(--accent)] bg-[var(--control-bg)]/60 hover:bg-[var(--accent)]/10 transition-colors cursor-pointer"
                >
                  <RotateCcw size={13} className="shrink-0" />
                  <span>
                    {resetAllLabel ??
                      t('hotkeysSection.resetAllBtn', {
                        defaultValue: 'Przywróć wszystkie domyślne skróty',
                      })}
                  </span>
                </button>
              </div>
            )}
          </SettingSection>
        );
      })}

      {extraSections}
    </div>
  );
};
