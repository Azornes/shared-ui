import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Copy, Download } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { SystemFontFamily, UiSettings } from '../types/index.ts';
import { writeTextToClipboard } from '../utils/clipboard.ts';
import {
  ACCENT_PRESETS,
  BG_PRESETS,
  DEFAULT_ADVANCED_UI_SETTINGS,
  FG_PRESETS,
  THEME_PRESETS,
  applyThemeToDom,
  exportThemeConfig,
  getPresetPalette,
  isAdvancedUiCustomized,
  type ThemePresetId,
} from '../utils/themeEngine.ts';
import { ColorPresetDropdown } from './ColorPresetDropdown.tsx';
import {
  FontPickerDropdown,
  FontStylePickerDropdown,
  type FontStyleOption,
} from './FontPickerDropdown.tsx';
import { PixelNumberInput } from './PixelNumberInput.tsx';
import { ThemePickerDropdown } from './ThemePickerDropdown.tsx';

type ThemeFeedbackType =
  | 'copy'
  | 'export'
  | 'copy-light'
  | 'copy-dark'
  | 'export-light'
  | 'export-dark';

export interface AppearanceSettingsSectionProps<T extends UiSettings = UiSettings> {
  /** Active UI settings object (typically formData.ui in the host app) */
  ui: T;
  /** Called whenever any appearance field changes */
  onChange: (nextUi: T) => void;
  /** Optional list of installed OS font families and styles */
  systemFontFamilies?: SystemFontFamily[];
  /** Optional flat list of OS font names (derived from systemFontFamilies if omitted) */
  systemFonts?: string[];
  /** Automatically apply theme changes to the DOM via applyThemeToDom (default: true) */
  applyToDom?: boolean;
  /** Fallback theme preset ID when none is set in ui (default: 'coral') */
  defaultPresetId?: ThemePresetId;
  /** Optional custom heading; pass null to hide the top heading */
  title?: string | null;
  /** Optional default state for the Advanced collapsible panel */
  defaultAdvancedOpen?: boolean;
  /** Extra cards rendered inside the Advanced section (e.g. app-specific Audio Cues) */
  extraAdvancedCards?: React.ReactNode;
  /** Extra cards rendered below the Appearance & Advanced blocks */
  extraCards?: React.ReactNode;
  /** Optional clipboard override for theme JSON copy */
  onClipboardWrite?: (text: string) => void | Promise<void>;
  /** Optional export override for theme JSON download */
  onExportTheme?: (ui: T, mode?: 'light' | 'dark') => void;
}

function resolveEffectiveMode(theme?: UiSettings['theme']): 'dark' | 'light' {
  if (theme === 'light') return 'light';
  if (theme === 'dark') return 'dark';
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

function getStylesForFamily(
  familyName: string,
  systemFontFamilies: SystemFontFamily[]
): FontStyleOption[] {
  const clean = (familyName || 'system').replace(/['"]/g, '').split(',')[0].trim();
  if (clean === 'system') {
    const segoe = systemFontFamilies.find((f) => f.name.toLowerCase() === 'segoe ui');
    if (segoe && segoe.styles.length > 0) {
      return segoe.styles.map((s) => ({
        label: s.name,
        value: s.name,
        weight: s.weight,
        style: s.style,
      }));
    }
    return [
      { label: 'Regular', value: 'Regular', weight: 400, style: 'normal' },
      { label: 'Italic', value: 'Italic', weight: 400, style: 'italic' },
      { label: 'Semibold', value: 'Semibold', weight: 600, style: 'normal' },
      { label: 'Bold', value: 'Bold', weight: 700, style: 'normal' },
    ];
  }

  const matched = systemFontFamilies.find(
    (f) => f.name.toLowerCase() === clean.toLowerCase()
  );
  if (matched && matched.styles.length > 0) {
    return matched.styles.map((s) => ({
      label: s.name,
      value: s.name,
      weight: s.weight,
      style: s.style,
    }));
  }

  if (systemFontFamilies.length > 0) {
    return [{ label: 'Regular', value: 'Regular', weight: 400, style: 'normal' }];
  }

  return [
    { label: 'Regular', value: 'Regular', weight: 400, style: 'normal' },
    { label: 'Italic', value: 'Italic', weight: 400, style: 'italic' },
    { label: 'Bold', value: 'Bold', weight: 700, style: 'normal' },
  ];
}

export function AppearanceSettingsSection<T extends UiSettings = UiSettings>({
  ui,
  onChange,
  systemFontFamilies = [],
  systemFonts: systemFontsProp,
  applyToDom = true,
  defaultPresetId = 'coral',
  title,
  defaultAdvancedOpen = false,
  extraAdvancedCards,
  extraCards,
  onClipboardWrite,
  onExportTheme,
}: AppearanceSettingsSectionProps<T>): React.ReactElement {
  const { t } = useTranslation();

  const [isAdvancedOpen, setIsAdvancedOpen] = useState(defaultAdvancedOpen);
  const [uiSizePreview, setUiSizePreview] = useState<number | null>(null);
  const [codeSizePreview, setCodeSizePreview] = useState<number | null>(null);
  const uiSizePreviewRef = useRef<number | null>(null);
  const codeSizePreviewRef = useRef<number | null>(null);

  const [themeFeedback, setThemeFeedback] = useState<{
    type: ThemeFeedbackType;
    message: string;
  } | null>(null);
  const themeFeedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (themeFeedbackTimerRef.current) {
        clearTimeout(themeFeedbackTimerRef.current);
      }
    };
  }, []);

  const showThemeFeedback = useCallback((type: ThemeFeedbackType, message: string) => {
    if (themeFeedbackTimerRef.current) {
      clearTimeout(themeFeedbackTimerRef.current);
    }
    setThemeFeedback({ type, message });
    themeFeedbackTimerRef.current = setTimeout(() => {
      setThemeFeedback(null);
    }, 2200);
  }, []);

  const systemFonts = useMemo(() => {
    if (systemFontsProp && systemFontsProp.length > 0) {
      return systemFontsProp;
    }
    return systemFontFamilies.map((f) => f.name);
  }, [systemFontsProp, systemFontFamilies]);

  const effectiveMode = resolveEffectiveMode(ui.theme);

  const rawPreset = (ui.theme_preset as string) || defaultPresetId;
  const currentPreset = (rawPreset === 'paper' ? defaultPresetId : rawPreset) as ThemePresetId;
  const currentPresetObj = useMemo(
    () => THEME_PRESETS.find((p) => p.id === currentPreset) || THEME_PRESETS[0],
    [currentPreset]
  );
  const currentPresetPalette = useMemo(
    () => getPresetPalette(currentPresetObj, effectiveMode),
    [currentPresetObj, effectiveMode]
  );

  const currentAccent = ui.accent_color || currentPresetPalette.accent;
  const currentBg = ui.bg_color || currentPresetPalette.bg;
  const currentFg = ui.fg_color || currentPresetPalette.fgHeading;

  const lightPreset = (
    (ui.light_theme_preset as ThemePresetId) ||
    currentPreset ||
    defaultPresetId
  ) as ThemePresetId;
  const darkPreset = (
    (ui.dark_theme_preset as ThemePresetId) ||
    currentPreset ||
    defaultPresetId
  ) as ThemePresetId;

  const lightPresetObj = useMemo(
    () => THEME_PRESETS.find((p) => p.id === lightPreset) || THEME_PRESETS[0],
    [lightPreset]
  );
  const darkPresetObj = useMemo(
    () => THEME_PRESETS.find((p) => p.id === darkPreset) || THEME_PRESETS[0],
    [darkPreset]
  );

  const lightPresetPalette = useMemo(
    () => getPresetPalette(lightPresetObj, 'light'),
    [lightPresetObj]
  );
  const darkPresetPalette = useMemo(
    () => getPresetPalette(darkPresetObj, 'dark'),
    [darkPresetObj]
  );

  const lightAccent = ui.light_accent_color || lightPresetPalette.accent;
  const lightBg = ui.light_bg_color || lightPresetPalette.bg;
  const lightFg = ui.light_fg_color || lightPresetPalette.fgHeading;
  const lightFont = ui.light_font_family || ui.font_family || 'system';

  const darkAccent = ui.dark_accent_color || darkPresetPalette.accent;
  const darkBg = ui.dark_bg_color || darkPresetPalette.bg;
  const darkFg = ui.dark_fg_color || darkPresetPalette.fgHeading;
  const darkFont = ui.dark_font_family || ui.font_family || 'system';

  const commitUi = useCallback(
    (nextUi: T) => {
      if (applyToDom) {
        applyThemeToDom(nextUi);
      }
      onChange(nextUi);
    },
    [applyToDom, onChange]
  );

  const handleModeSelect = useCallback(
    (mode: 'system' | 'light' | 'dark') => {
      if (ui.separate_light_dark) {
        commitUi({ ...ui, theme: mode });
        return;
      }
      const nextEffective = resolveEffectiveMode(mode);
      const palette = getPresetPalette(currentPresetObj, nextEffective);
      commitUi({
        ...ui,
        theme: mode,
        theme_preset: currentPreset,
        accent_color: palette.accent,
        bg_color: palette.bg,
        fg_color: palette.fgHeading,
      });
    },
    [ui, currentPreset, currentPresetObj, commitUi]
  );

  const handlePresetChange = (preset: ThemePresetId) => {
    const matched = THEME_PRESETS.find((p) => p.id === preset);
    if (!matched) return;
    const palette = getPresetPalette(matched, effectiveMode);
    commitUi({
      ...ui,
      theme: ui.theme || 'dark',
      theme_preset: preset,
      accent_color: palette.accent,
      bg_color: palette.bg,
      fg_color: palette.fgHeading,
    });
  };

  const handleLightPresetChange = (preset: ThemePresetId) => {
    const matched = THEME_PRESETS.find((p) => p.id === preset);
    if (!matched) return;
    const pal = getPresetPalette(matched, 'light');
    commitUi({
      ...ui,
      light_theme_preset: preset,
      light_accent_color: pal.accent,
      light_bg_color: pal.bg,
      light_fg_color: pal.fgHeading,
    });
  };

  const handleDarkPresetChange = (preset: ThemePresetId) => {
    const matched = THEME_PRESETS.find((p) => p.id === preset);
    if (!matched) return;
    const pal = getPresetPalette(matched, 'dark');
    commitUi({
      ...ui,
      dark_theme_preset: preset,
      dark_accent_color: pal.accent,
      dark_bg_color: pal.bg,
      dark_fg_color: pal.fgHeading,
    });
  };

  const handleFontFamilyChange = (font: string) => {
    const familyStyles = getStylesForFamily(font, systemFontFamilies);
    const currentStyle = ui.ui_font_style || '';
    const hasCurrent = familyStyles.some(
      (s) =>
        s.value.toLowerCase() === currentStyle.toLowerCase() ||
        s.label.toLowerCase() === currentStyle.toLowerCase()
    );
    const nextStyle = hasCurrent ? currentStyle : familyStyles[0]?.value || 'Regular';

    let nextContentStyle = ui.content_font_style;
    if ((ui.content_font || 'same_as_ui') === 'same_as_ui') {
      const hasContentStyle = familyStyles.some(
        (s) =>
          s.value.toLowerCase() === (ui.content_font_style || '').toLowerCase() ||
          s.label.toLowerCase() === (ui.content_font_style || '').toLowerCase()
      );
      if (!hasContentStyle) {
        nextContentStyle = familyStyles[0]?.value || 'Regular';
      }
    }

    commitUi({
      ...ui,
      font_family: font,
      ui_font_style: nextStyle,
      ...(nextContentStyle ? { content_font_style: nextContentStyle } : {}),
    });
  };

  const handleUiFontSizeChange = (size: number) => {
    const validSize = Math.max(10, Math.min(24, size || 14));
    commitUi({ ...ui, ui_font_size: validSize });
  };

  const handleCodeFontSizeChange = (size: number) => {
    const validSize = Math.max(8, Math.min(22, size || 12));
    commitUi({ ...ui, code_font_size: validSize });
  };

  const handleUiSliderPointerDown = () => {
    const onPointerUp = () => {
      window.removeEventListener('pointerup', onPointerUp);
      if (uiSizePreviewRef.current !== null) {
        const finalVal = uiSizePreviewRef.current;
        uiSizePreviewRef.current = null;
        handleUiFontSizeChange(finalVal);
        setUiSizePreview(null);
      }
    };
    window.addEventListener('pointerup', onPointerUp);
  };

  const handleCodeSliderPointerDown = () => {
    const onPointerUp = () => {
      window.removeEventListener('pointerup', onPointerUp);
      if (codeSizePreviewRef.current !== null) {
        const finalVal = codeSizePreviewRef.current;
        codeSizePreviewRef.current = null;
        handleCodeFontSizeChange(finalVal);
        setCodeSizePreview(null);
      }
    };
    window.addEventListener('pointerup', onPointerUp);
  };

  const handleSeparateLightDarkChange = (val: boolean) => {
    let nextUi: T = { ...ui, separate_light_dark: val };
    if (val) {
      const isCurrentlyLight = (ui.theme || 'dark') === 'light';
      nextUi = {
        ...nextUi,
        light_theme_preset: lightPreset,
        dark_theme_preset: darkPreset,
        light_accent_color:
          ui.light_accent_color ||
          (isCurrentlyLight ? ui.accent_color : lightPresetPalette.accent) ||
          lightPresetPalette.accent,
        light_bg_color:
          ui.light_bg_color ||
          (isCurrentlyLight ? ui.bg_color : lightPresetPalette.bg) ||
          lightPresetPalette.bg,
        light_fg_color:
          ui.light_fg_color ||
          (isCurrentlyLight ? ui.fg_color : lightPresetPalette.fgHeading) ||
          lightPresetPalette.fgHeading,
        light_font_family: ui.light_font_family || ui.font_family || 'system',
        dark_accent_color:
          ui.dark_accent_color ||
          (!isCurrentlyLight ? ui.accent_color : darkPresetPalette.accent) ||
          darkPresetPalette.accent,
        dark_bg_color:
          ui.dark_bg_color ||
          (!isCurrentlyLight ? ui.bg_color : darkPresetPalette.bg) ||
          darkPresetPalette.bg,
        dark_fg_color:
          ui.dark_fg_color ||
          (!isCurrentlyLight ? ui.fg_color : darkPresetPalette.fgHeading) ||
          darkPresetPalette.fgHeading,
        dark_font_family: ui.dark_font_family || ui.font_family || 'system',
      };
    }
    commitUi(nextUi);
  };

  const handleContentFontChange = (font: string) => {
    const resolvedFamily = font === 'same_as_ui' ? ui.font_family || 'system' : font;
    const familyStyles = getStylesForFamily(resolvedFamily, systemFontFamilies);
    const currentStyle = ui.content_font_style || '';
    const hasCurrent = familyStyles.some(
      (s) =>
        s.value.toLowerCase() === currentStyle.toLowerCase() ||
        s.label.toLowerCase() === currentStyle.toLowerCase()
    );
    const nextStyle = hasCurrent ? currentStyle : familyStyles[0]?.value || 'Regular';
    commitUi({ ...ui, content_font: font, content_font_style: nextStyle });
  };

  const handleCodeFontChange = (font: string) => {
    const familyStyles = getStylesForFamily(font, systemFontFamilies);
    const currentStyle = ui.code_font_style || '';
    const hasCurrent = familyStyles.some(
      (s) =>
        s.value.toLowerCase() === currentStyle.toLowerCase() ||
        s.label.toLowerCase() === currentStyle.toLowerCase()
    );
    const nextStyle = hasCurrent ? currentStyle : familyStyles[0]?.value || 'Regular';
    commitUi({ ...ui, code_font: font, code_font_style: nextStyle });
  };

  const handleResetAdvancedAppearance = () => {
    commitUi({
      ...ui,
      ...(DEFAULT_ADVANCED_UI_SETTINGS as Partial<UiSettings>),
    });
  };

  const handleCopyThemeConfig = async (mode?: 'light' | 'dark') => {
    try {
      let configObj: Record<string, unknown>;
      if (mode === 'light') {
        configObj = {
          mode: 'light',
          preset: lightPreset,
          accent: lightAccent,
          bg: lightBg,
          fg: lightFg,
          font_family: lightFont,
          ui_font_size: ui.ui_font_size ?? 14,
          code_font_size: ui.code_font_size ?? 12,
          reduce_motion: ui.reduce_motion || 'system',
        };
      } else if (mode === 'dark') {
        configObj = {
          mode: 'dark',
          preset: darkPreset,
          accent: darkAccent,
          bg: darkBg,
          fg: darkFg,
          font_family: darkFont,
          ui_font_size: ui.ui_font_size ?? 14,
          code_font_size: ui.code_font_size ?? 12,
          reduce_motion: ui.reduce_motion || 'system',
        };
      } else {
        configObj = {
          preset: currentPreset,
          theme: ui.theme,
          accent: currentAccent,
          bg: currentBg,
          fg: currentFg,
          font_family: ui.font_family || 'system',
          ui_font_size: ui.ui_font_size ?? 14,
          code_font_size: ui.code_font_size ?? 12,
          reduce_motion: ui.reduce_motion || 'system',
          separate_light_dark: ui.separate_light_dark ?? false,
          ui_font_style: ui.ui_font_style || 'normal',
          content_font: ui.content_font || 'same_as_ui',
          content_font_style: ui.content_font_style || 'normal',
          code_font: ui.code_font || 'system',
          code_font_style: ui.code_font_style || 'normal',
          translucent_sidebar: ui.translucent_sidebar === true,
          contrast: ui.contrast ?? 60,
        };
      }
      const serialized = JSON.stringify(configObj, null, 2);
      if (onClipboardWrite) {
        await onClipboardWrite(serialized);
      } else {
        await writeTextToClipboard(serialized);
      }
      showThemeFeedback(
        mode === 'light' ? 'copy-light' : mode === 'dark' ? 'copy-dark' : 'copy',
        mode === 'light'
          ? t('appearanceSection.copiedLightTheme', {
              defaultValue: 'Skopiowano motyw jasny!',
            })
          : mode === 'dark'
            ? t('appearanceSection.copiedDarkTheme', {
                defaultValue: 'Skopiowano motyw ciemny!',
              })
            : t('appearanceSection.copiedTheme', { defaultValue: 'Skopiowano motyw!' })
      );
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  const handleExportTheme = (mode?: 'light' | 'dark') => {
    if (onExportTheme) {
      onExportTheme(ui, mode);
    } else {
      exportThemeConfig(ui, mode);
    }
    showThemeFeedback(
      mode === 'light' ? 'export-light' : mode === 'dark' ? 'export-dark' : 'export',
      mode === 'light'
        ? t('appearanceSection.savedLightTheme', { defaultValue: 'Zapisano motyw jasny!' })
        : mode === 'dark'
          ? t('appearanceSection.savedDarkTheme', { defaultValue: 'Zapisano motyw ciemny!' })
          : t('appearanceSection.savedTheme', { defaultValue: 'Zapisano motyw!' })
    );
  };

  const isAdvancedCustomized = isAdvancedUiCustomized(ui);

  const buildCustomColorLabel = (
    currentColor: string,
    presets: { value: string }[],
    presetDefaultColor: string,
    presetName: string,
    fallbackCustomLabel: string
  ): string | undefined => {
    if (presets.some((p) => p.value.toLowerCase() === currentColor.toLowerCase())) {
      return undefined;
    }
    if (presetDefaultColor.toLowerCase() === currentColor.toLowerCase()) {
      return t('appearanceSection.themeDefaultOption', {
        preset: presetName.split(' (')[0],
        defaultValue: `Domyślny motywu (${presetName.split(' (')[0]})`,
      });
    }
    return fallbackCustomLabel;
  };

  const customAccentFallback = t('appearanceSection.customAccentOption', {
    defaultValue: 'Niestandardowy',
  });
  const customColorFallback = t('appearanceSection.customOption', {
    defaultValue: 'Własny',
  });

  const currentUiSize = uiSizePreview ?? ui.ui_font_size ?? 14;
  const uiPct = Math.round(((currentUiSize - 10) / (24 - 10)) * 100);
  const currentCodeSize = codeSizePreview ?? ui.code_font_size ?? 12;
  const codePct = Math.round(((currentCodeSize - 8) / (22 - 8)) * 100);
  const contrastVal = ui.contrast ?? 60;
  const contrastPct = Math.round(((contrastVal - 20) / (100 - 20)) * 100);

  return (
    <div className="space-y-6">
      {title !== null && (
        <div>
          <h2 className="text-2xl font-bold text-[var(--fg-heading)] tracking-tight">
            {title ?? t('appearanceSection.title', { defaultValue: 'Wygląd' })}
          </h2>
        </div>
      )}

      {/* Section: Visual Style */}
      <div className="space-y-3">
        <div className="text-xs font-semibold text-[var(--fg-dim)] uppercase tracking-wider">
          {t('appearanceSection.visualStyle', { defaultValue: 'Styl wizualny' })}
        </div>

        {/* Card 1: Mode with 3 graphical preview thumbnails */}
        <div className="chatgpt-card">
          <div className="chatgpt-setting-row !py-3.5">
            <div>
              <div className="text-sm font-medium text-[var(--fg-heading)]">
                {t('appearanceSection.modeLabel', { defaultValue: 'Tryb' })}
              </div>
              <div className="text-xs text-[var(--fg-dim)] mt-0.5">
                {ui.theme === 'system'
                  ? t('appearanceSection.modeDescSystem', {
                      defaultValue: 'Automatycznie dopasowany do motywu systemu',
                    })
                  : ui.theme === 'light'
                    ? t('appearanceSection.modeDescLight', {
                        defaultValue: 'Tryb jasny (wysoki kontrast i czytelność)',
                      })
                    : t('appearanceSection.modeDescDark', {
                        defaultValue: 'Tryb ciemny (redukcja zmęczenia wzroku)',
                      })}
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {/* 1. System Thumbnail */}
              <button
                type="button"
                title={t('appearanceSection.modeTitleSystem', {
                  defaultValue: 'System (Automatyczny)',
                })}
                onClick={() => handleModeSelect('system')}
                className={`w-[68px] h-[46px] rounded-lg overflow-hidden flex border transition-all cursor-pointer relative ${
                  ui.theme === 'system'
                    ? 'border-[var(--accent)] ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--bg)] shadow-md'
                    : 'border-[var(--border)] hover:border-[var(--border-strong)] opacity-70 hover:opacity-100'
                }`}
              >
                <div className="w-1/2 h-full bg-[#f8f8f6] p-1.5 flex flex-col justify-between border-r border-black/10">
                  <div className="w-2.5 h-2.5 rounded-full border border-black/15 bg-white flex items-center justify-center">
                    <div className="w-1 h-1 rounded-full bg-[var(--accent)]" />
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <div className="w-full h-0.5 rounded-full bg-[var(--accent)]" />
                    <div className="w-4/5 h-0.5 rounded-full bg-neutral-300" />
                    <div className="w-3/5 h-0.5 rounded-full bg-neutral-300" />
                  </div>
                </div>
                <div className="w-1/2 h-full bg-[#181818] p-1.5 flex flex-col justify-between">
                  <div className="w-2.5 h-2.5 rounded-full border border-white/20 bg-neutral-800 flex items-center justify-center">
                    <div className="w-1 h-1 rounded-full bg-[var(--accent)]" />
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <div className="w-full h-0.5 rounded-full bg-[var(--accent)]" />
                    <div className="w-4/5 h-0.5 rounded-full bg-neutral-600" />
                    <div className="w-3/5 h-0.5 rounded-full bg-neutral-600" />
                  </div>
                </div>
              </button>

              {/* 2. Light Thumbnail */}
              <button
                type="button"
                title={t('appearanceSection.modeTitleLight', { defaultValue: 'Jasny' })}
                onClick={() => handleModeSelect('light')}
                className={`w-[68px] h-[46px] rounded-lg overflow-hidden bg-[#ffffff] p-1.5 flex flex-col justify-between border transition-all cursor-pointer relative ${
                  ui.theme === 'light'
                    ? 'border-[var(--accent)] ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--bg)] shadow-md'
                    : 'border-[var(--border)] hover:border-[var(--border-strong)] opacity-70 hover:opacity-100'
                }`}
              >
                <div className="w-2.5 h-2.5 rounded-full border border-black/15 bg-neutral-100 flex items-center justify-center">
                  <div className="w-1 h-1 rounded-full bg-blue-500" />
                </div>
                <div className="flex flex-col gap-0.5">
                  <div className="w-full h-0.5 rounded-full bg-blue-500" />
                  <div className="w-4/5 h-0.5 rounded-full bg-neutral-300" />
                  <div className="w-3/5 h-0.5 rounded-full bg-neutral-300" />
                </div>
              </button>

              {/* 3. Dark Thumbnail */}
              <button
                type="button"
                title={t('appearanceSection.modeTitleDark', { defaultValue: 'Ciemny' })}
                onClick={() => handleModeSelect('dark')}
                className={`w-[68px] h-[46px] rounded-lg overflow-hidden bg-[#181818] p-1.5 flex flex-col justify-between border transition-all cursor-pointer relative ${
                  ui.theme === 'dark'
                    ? 'border-[var(--accent)] ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--bg)] shadow-md'
                    : 'border-[var(--border)] hover:border-[var(--border-strong)] opacity-70 hover:opacity-100'
                }`}
              >
                <div className="w-2.5 h-2.5 rounded-full border border-white/20 bg-neutral-800 flex items-center justify-center">
                  <div className="w-1 h-1 rounded-full bg-blue-400" />
                </div>
                <div className="flex flex-col gap-0.5">
                  <div className="w-full h-0.5 rounded-full bg-blue-400" />
                  <div className="w-4/5 h-0.5 rounded-full bg-neutral-600" />
                  <div className="w-3/5 h-0.5 rounded-full bg-neutral-600" />
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Card 2: Visual Style Options (Separate Light & Dark OR Single Unified) */}
        {ui.separate_light_dark ? (
          <>
            {/* Card 2A: Light theme */}
            <div className="chatgpt-card !overflow-visible relative z-30">
              <div className="chatgpt-setting-row is-compact">
                <div className="text-sm font-medium text-[var(--fg-heading)]">
                  {t('appearanceSection.lightTheme', { defaultValue: 'Motyw jasny' })}
                </div>
                <div className="flex items-center gap-2">
                  {themeFeedback &&
                    (themeFeedback.type === 'copy-light' ||
                      themeFeedback.type === 'export-light') && (
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white bg-[var(--accent)] px-2.5 py-0.5 rounded-full shadow-xs whitespace-nowrap animate-in fade-in zoom-in-95 duration-150">
                        <Check size={11} strokeWidth={2.5} />
                        {themeFeedback.message}
                      </span>
                    )}
                  <button
                    type="button"
                    onClick={() => handleExportTheme('light')}
                    title={t('appearanceSection.exportLightTitle', {
                      defaultValue: 'Pobierz konfigurację motywu jasnego jako plik JSON',
                    })}
                    className="p-1.5 border border-[var(--border)] text-[var(--fg-dim)] hover:text-[var(--fg)] hover:bg-[var(--control-bg)] hover:border-[var(--border-strong)] rounded-md transition-colors cursor-pointer"
                  >
                    {themeFeedback?.type === 'export-light' ? (
                      <Check size={14} className="text-emerald-400" />
                    ) : (
                      <Download size={14} />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyThemeConfig('light')}
                    title={t('appearanceSection.copyLightTitle', {
                      defaultValue: 'Kopiuj konfigurację motywu jasnego do schowka',
                    })}
                    className="p-1.5 border border-[var(--border)] text-[var(--fg-dim)] hover:text-[var(--fg)] hover:bg-[var(--control-bg)] hover:border-[var(--border-strong)] rounded-md transition-colors cursor-pointer"
                  >
                    {themeFeedback?.type === 'copy-light' ? (
                      <Check size={14} className="text-emerald-400" />
                    ) : (
                      <Copy size={14} />
                    )}
                  </button>
                  <ThemePickerDropdown
                    currentPresetId={lightPreset}
                    onSelectPreset={handleLightPresetChange}
                    currentMode="light"
                  />
                </div>
              </div>

              <div className="chatgpt-setting-row is-compact">
                <div className="text-sm font-medium text-[var(--fg-heading)]">
                  {t('appearanceSection.accent', { defaultValue: 'Akcent' })}
                </div>
                <ColorPresetDropdown
                  value={lightAccent}
                  onChange={(accent) => commitUi({ ...ui, light_accent_color: accent })}
                  presets={ACCENT_PRESETS}
                  customOptionLabel={buildCustomColorLabel(
                    lightAccent,
                    ACCENT_PRESETS,
                    lightPresetPalette.accent,
                    lightPresetObj.name,
                    customAccentFallback
                  )}
                  title={t('appearanceSection.selectAccentTitle', {
                    defaultValue: 'Wybierz kolor akcentu',
                  })}
                  ariaLabel={`${t('appearanceSection.accent', { defaultValue: 'Akcent' })} (${t('appearanceSection.lightTheme', { defaultValue: 'Motyw jasny' })})`}
                />
              </div>

              <div className="chatgpt-setting-row is-compact">
                <div className="text-sm font-medium text-[var(--fg-heading)]">
                  {t('appearanceSection.background', { defaultValue: 'Tło' })}
                </div>
                <ColorPresetDropdown
                  value={lightBg}
                  onChange={(bg) => commitUi({ ...ui, light_bg_color: bg })}
                  presets={BG_PRESETS}
                  customOptionLabel={buildCustomColorLabel(
                    lightBg,
                    BG_PRESETS,
                    lightPresetPalette.bg,
                    lightPresetObj.name,
                    customColorFallback
                  )}
                  title={t('appearanceSection.selectBgTitle', {
                    defaultValue: 'Wybierz kolor tła',
                  })}
                  ariaLabel={`${t('appearanceSection.background', { defaultValue: 'Tło' })} (${t('appearanceSection.lightTheme', { defaultValue: 'Motyw jasny' })})`}
                />
              </div>

              <div className="chatgpt-setting-row is-compact">
                <div className="text-sm font-medium text-[var(--fg-heading)]">
                  {t('appearanceSection.foreground', { defaultValue: 'Pierwszy plan' })}
                </div>
                <ColorPresetDropdown
                  value={lightFg}
                  onChange={(fg) => commitUi({ ...ui, light_fg_color: fg })}
                  presets={FG_PRESETS}
                  customOptionLabel={buildCustomColorLabel(
                    lightFg,
                    FG_PRESETS,
                    lightPresetPalette.fgHeading,
                    lightPresetObj.name,
                    customColorFallback
                  )}
                  title={t('appearanceSection.selectFgTitle', {
                    defaultValue: 'Wybierz kolor pierwszego planu',
                  })}
                  ariaLabel={`${t('appearanceSection.foreground', { defaultValue: 'Pierwszy plan' })} (${t('appearanceSection.lightTheme', { defaultValue: 'Motyw jasny' })})`}
                />
              </div>

              <div className="chatgpt-setting-row is-compact">
                <div className="text-sm font-medium text-[var(--fg-heading)]">
                  {t('appearanceSection.font', { defaultValue: 'Czcionka' })}
                </div>
                <FontPickerDropdown
                  value={lightFont}
                  onChange={(val) => commitUi({ ...ui, light_font_family: val })}
                  systemFonts={systemFonts}
                  topOptions={[{ label: t('appearanceSection.systemFont', { defaultValue: 'System' }), value: 'system' }]}
                  ariaLabel={t('appearanceSection.selectFontAria', {
                    defaultValue: 'Wybierz czcionkę interfejsu',
                  })}
                />
              </div>
            </div>

            {/* Card 2B: Dark theme */}
            <div className="chatgpt-card !overflow-visible relative z-20">
              <div className="chatgpt-setting-row is-compact">
                <div className="text-sm font-medium text-[var(--fg-heading)]">
                  {t('appearanceSection.darkTheme', { defaultValue: 'Motyw ciemny' })}
                </div>
                <div className="flex items-center gap-2">
                  {themeFeedback &&
                    (themeFeedback.type === 'copy-dark' ||
                      themeFeedback.type === 'export-dark') && (
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white bg-[var(--accent)] px-2.5 py-0.5 rounded-full shadow-xs whitespace-nowrap animate-in fade-in zoom-in-95 duration-150">
                        <Check size={11} strokeWidth={2.5} />
                        {themeFeedback.message}
                      </span>
                    )}
                  <button
                    type="button"
                    onClick={() => handleExportTheme('dark')}
                    title={t('appearanceSection.exportDarkTitle', {
                      defaultValue: 'Pobierz konfigurację motywu ciemnego jako plik JSON',
                    })}
                    className="p-1.5 border border-[var(--border)] text-[var(--fg-dim)] hover:text-[var(--fg)] hover:bg-[var(--control-bg)] hover:border-[var(--border-strong)] rounded-md transition-colors cursor-pointer"
                  >
                    {themeFeedback?.type === 'export-dark' ? (
                      <Check size={14} className="text-emerald-400" />
                    ) : (
                      <Download size={14} />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyThemeConfig('dark')}
                    title={t('appearanceSection.copyDarkTitle', {
                      defaultValue: 'Kopiuj konfigurację motywu ciemnego do schowka',
                    })}
                    className="p-1.5 border border-[var(--border)] text-[var(--fg-dim)] hover:text-[var(--fg)] hover:bg-[var(--control-bg)] hover:border-[var(--border-strong)] rounded-md transition-colors cursor-pointer"
                  >
                    {themeFeedback?.type === 'copy-dark' ? (
                      <Check size={14} className="text-emerald-400" />
                    ) : (
                      <Copy size={14} />
                    )}
                  </button>
                  <ThemePickerDropdown
                    currentPresetId={darkPreset}
                    onSelectPreset={handleDarkPresetChange}
                    currentMode="dark"
                  />
                </div>
              </div>

              <div className="chatgpt-setting-row is-compact">
                <div className="text-sm font-medium text-[var(--fg-heading)]">
                  {t('appearanceSection.accent', { defaultValue: 'Akcent' })}
                </div>
                <ColorPresetDropdown
                  value={darkAccent}
                  onChange={(accent) => commitUi({ ...ui, dark_accent_color: accent })}
                  presets={ACCENT_PRESETS}
                  customOptionLabel={buildCustomColorLabel(
                    darkAccent,
                    ACCENT_PRESETS,
                    darkPresetPalette.accent,
                    darkPresetObj.name,
                    customAccentFallback
                  )}
                  title={t('appearanceSection.selectAccentTitle', {
                    defaultValue: 'Wybierz kolor akcentu',
                  })}
                  ariaLabel={`${t('appearanceSection.accent', { defaultValue: 'Akcent' })} (${t('appearanceSection.darkTheme', { defaultValue: 'Motyw ciemny' })})`}
                />
              </div>

              <div className="chatgpt-setting-row is-compact">
                <div className="text-sm font-medium text-[var(--fg-heading)]">
                  {t('appearanceSection.background', { defaultValue: 'Tło' })}
                </div>
                <ColorPresetDropdown
                  value={darkBg}
                  onChange={(bg) => commitUi({ ...ui, dark_bg_color: bg })}
                  presets={BG_PRESETS}
                  customOptionLabel={buildCustomColorLabel(
                    darkBg,
                    BG_PRESETS,
                    darkPresetPalette.bg,
                    darkPresetObj.name,
                    customColorFallback
                  )}
                  title={t('appearanceSection.selectBgTitle', {
                    defaultValue: 'Wybierz kolor tła',
                  })}
                  ariaLabel={`${t('appearanceSection.background', { defaultValue: 'Tło' })} (${t('appearanceSection.darkTheme', { defaultValue: 'Motyw ciemny' })})`}
                />
              </div>

              <div className="chatgpt-setting-row is-compact">
                <div className="text-sm font-medium text-[var(--fg-heading)]">
                  {t('appearanceSection.foreground', { defaultValue: 'Pierwszy plan' })}
                </div>
                <ColorPresetDropdown
                  value={darkFg}
                  onChange={(fg) => commitUi({ ...ui, dark_fg_color: fg })}
                  presets={FG_PRESETS}
                  customOptionLabel={buildCustomColorLabel(
                    darkFg,
                    FG_PRESETS,
                    darkPresetPalette.fgHeading,
                    darkPresetObj.name,
                    customColorFallback
                  )}
                  title={t('appearanceSection.selectFgTitle', {
                    defaultValue: 'Wybierz kolor pierwszego planu',
                  })}
                  ariaLabel={`${t('appearanceSection.foreground', { defaultValue: 'Pierwszy plan' })} (${t('appearanceSection.darkTheme', { defaultValue: 'Motyw ciemny' })})`}
                />
              </div>

              <div className="chatgpt-setting-row is-compact">
                <div className="text-sm font-medium text-[var(--fg-heading)]">
                  {t('appearanceSection.font', { defaultValue: 'Czcionka' })}
                </div>
                <FontPickerDropdown
                  value={darkFont}
                  onChange={(val) => commitUi({ ...ui, dark_font_family: val })}
                  systemFonts={systemFonts}
                  topOptions={[{ label: t('appearanceSection.systemFont', { defaultValue: 'System' }), value: 'system' }]}
                  ariaLabel={t('appearanceSection.selectFontAria', {
                    defaultValue: 'Wybierz czcionkę interfejsu',
                  })}
                />
              </div>
            </div>
          </>
        ) : (
          /* Single Unified Card: Theme */
          <div className="chatgpt-card !overflow-visible relative z-30">
            <div className="chatgpt-setting-row is-compact">
              <div className="text-sm font-medium text-[var(--fg-heading)]">
                {t('appearanceSection.theme', { defaultValue: 'Motyw' })}
              </div>
              <div className="flex items-center gap-2">
                {themeFeedback && !themeFeedback.type.includes('-') && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white bg-[var(--accent)] px-2.5 py-0.5 rounded-full shadow-xs whitespace-nowrap animate-in fade-in zoom-in-95 duration-150">
                    <Check size={11} strokeWidth={2.5} />
                    {themeFeedback.message}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => handleExportTheme()}
                  title={t('appearanceSection.exportThemeTitle', {
                    defaultValue: 'Pobierz konfigurację motywu jako plik JSON',
                  })}
                  className="p-1.5 border border-[var(--border)] text-[var(--fg-dim)] hover:text-[var(--fg)] hover:bg-[var(--control-bg)] hover:border-[var(--border-strong)] rounded-md transition-colors cursor-pointer"
                >
                  {themeFeedback?.type === 'export' ? (
                    <Check size={14} className="text-emerald-400" />
                  ) : (
                    <Download size={14} />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyThemeConfig()}
                  title={t('appearanceSection.copyThemeTitle', {
                    defaultValue: 'Kopiuj konfigurację motywu do schowka',
                  })}
                  className="p-1.5 border border-[var(--border)] text-[var(--fg-dim)] hover:text-[var(--fg)] hover:bg-[var(--control-bg)] hover:border-[var(--border-strong)] rounded-md transition-colors cursor-pointer"
                >
                  {themeFeedback?.type === 'copy' ? (
                    <Check size={14} className="text-emerald-400" />
                  ) : (
                    <Copy size={14} />
                  )}
                </button>
                <ThemePickerDropdown
                  currentPresetId={currentPreset}
                  onSelectPreset={handlePresetChange}
                  currentMode={effectiveMode}
                />
              </div>
            </div>

            <div className="chatgpt-setting-row is-compact">
              <div className="text-sm font-medium text-[var(--fg-heading)]">
                {t('appearanceSection.accent', { defaultValue: 'Akcent' })}
              </div>
              <ColorPresetDropdown
                value={currentAccent}
                onChange={(accent) => commitUi({ ...ui, accent_color: accent })}
                presets={ACCENT_PRESETS}
                customOptionLabel={buildCustomColorLabel(
                  currentAccent,
                  ACCENT_PRESETS,
                  currentPresetPalette.accent,
                  currentPresetObj.name,
                  customColorFallback
                )}
                title={t('appearanceSection.selectAccentTitle', {
                  defaultValue: 'Wybierz kolor akcentu',
                })}
                ariaLabel={t('appearanceSection.accent', { defaultValue: 'Akcent' })}
              />
            </div>

            <div className="chatgpt-setting-row is-compact">
              <div className="text-sm font-medium text-[var(--fg-heading)]">
                {t('appearanceSection.background', { defaultValue: 'Tło' })}
              </div>
              <ColorPresetDropdown
                value={currentBg}
                onChange={(bg) => commitUi({ ...ui, bg_color: bg })}
                presets={BG_PRESETS}
                customOptionLabel={buildCustomColorLabel(
                  currentBg,
                  BG_PRESETS,
                  currentPresetPalette.bg,
                  currentPresetObj.name,
                  customColorFallback
                )}
                title={t('appearanceSection.selectBgTitle', {
                  defaultValue: 'Wybierz kolor tła',
                })}
                ariaLabel={t('appearanceSection.background', { defaultValue: 'Tło' })}
              />
            </div>

            <div className="chatgpt-setting-row is-compact">
              <div className="text-sm font-medium text-[var(--fg-heading)]">
                {t('appearanceSection.foreground', { defaultValue: 'Pierwszy plan' })}
              </div>
              <ColorPresetDropdown
                value={currentFg}
                onChange={(fg) => commitUi({ ...ui, fg_color: fg })}
                presets={FG_PRESETS}
                customOptionLabel={buildCustomColorLabel(
                  currentFg,
                  FG_PRESETS,
                  currentPresetPalette.fgHeading,
                  currentPresetObj.name,
                  customColorFallback
                )}
                title={t('appearanceSection.selectFgTitle', {
                  defaultValue: 'Wybierz kolor pierwszego planu',
                })}
                ariaLabel={t('appearanceSection.foreground', { defaultValue: 'Pierwszy plan' })}
              />
            </div>

            <div className="chatgpt-setting-row is-compact">
              <div className="text-sm font-medium text-[var(--fg-heading)]">
                {t('appearanceSection.font', { defaultValue: 'Czcionka' })}
              </div>
              <FontPickerDropdown
                value={ui.font_family || 'system'}
                onChange={handleFontFamilyChange}
                systemFonts={systemFonts}
                topOptions={[{ label: t('appearanceSection.systemFont', { defaultValue: 'System' }), value: 'system' }]}
                ariaLabel={t('appearanceSection.selectFontAria', {
                  defaultValue: 'Wybierz czcionkę interfejsu',
                })}
              />
            </div>
          </div>
        )}

        {/* Collapsible: Advanced */}
        <div className="pt-2">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setIsAdvancedOpen(!isAdvancedOpen)}
              className="flex items-center gap-1.5 text-xs font-medium text-[var(--fg-dim)] hover:text-[var(--fg)] cursor-pointer transition-colors"
            >
              <ChevronDown
                size={14}
                className={`transition-transform duration-200 ${isAdvancedOpen ? 'rotate-180' : ''}`}
              />
              <span>
                {t('appearanceSection.advancedToggle', { defaultValue: 'Zaawansowane' })}
              </span>
            </button>

            {isAdvancedCustomized && (
              <button
                type="button"
                onClick={handleResetAdvancedAppearance}
                className="text-xs font-medium text-[var(--fg-dim)] hover:text-[var(--fg)] cursor-pointer transition-colors hover:underline"
                title={t('appearanceSection.resetDefaultsTitle', {
                  defaultValue: 'Przywróć domyślne wartości ustawień zaawansowanych wyglądu',
                })}
              >
                {t('appearanceSection.resetDefaults', {
                  defaultValue: 'Przywróć ustawienia domyślne',
                })}
              </button>
            )}
          </div>

          {isAdvancedOpen && (
            <div className="mt-3 space-y-3.5">
              {/* Card 3: Font sizes */}
              <div className="chatgpt-card">
                <div className="chatgpt-setting-row">
                  <div>
                    <div className="text-sm font-medium text-[var(--fg-heading)]">
                      {t('appearanceSection.uiFontSizeLabel', {
                        defaultValue: 'Rozmiar czcionki interfejsu użytkownika',
                      })}
                    </div>
                    <div className="text-xs text-[var(--fg-dim)] mt-0.5">
                      {t('appearanceSection.uiFontSizeDesc', {
                        defaultValue: 'Dostosuj podstawowy rozmiar tekstu w aplikacji',
                      })}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min="10"
                      max="24"
                      step="1"
                      value={currentUiSize}
                      onPointerDown={handleUiSliderPointerDown}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        uiSizePreviewRef.current = val;
                        setUiSizePreview(val);
                      }}
                      onKeyUp={() => {
                        if (uiSizePreviewRef.current !== null) {
                          const finalVal = uiSizePreviewRef.current;
                          uiSizePreviewRef.current = null;
                          handleUiFontSizeChange(finalVal);
                          setUiSizePreview(null);
                        }
                      }}
                      className="chatgpt-slider w-28 sm:w-36"
                      style={{
                        background: `linear-gradient(to right, var(--accent) 0%, var(--accent) ${uiPct}%, var(--border) ${uiPct}%, var(--border) 100%)`,
                      }}
                    />
                    <PixelNumberInput
                      value={currentUiSize}
                      min={10}
                      max={24}
                      defaultValue={14}
                      onChange={(val) => {
                        uiSizePreviewRef.current = null;
                        handleUiFontSizeChange(val);
                        setUiSizePreview(null);
                      }}
                      onPreviewChange={(val) => {
                        uiSizePreviewRef.current = val;
                        setUiSizePreview(val);
                      }}
                      ariaLabel={t('appearanceSection.uiFontSizeLabel', {
                        defaultValue: 'Rozmiar czcionki interfejsu użytkownika',
                      })}
                    />
                  </div>
                </div>

                <div className="chatgpt-setting-row">
                  <div>
                    <div className="text-sm font-medium text-[var(--fg-heading)]">
                      {t('appearanceSection.codeFontSizeLabel', {
                        defaultValue: 'Rozmiar czcionki kodu',
                      })}
                    </div>
                    <div className="text-xs text-[var(--fg-dim)] mt-0.5">
                      {t('appearanceSection.codeFontSizeDesc', {
                        defaultValue:
                          'Dopasuj podstawowy rozmiar używany dla kodu i bloków o stałej szerokości',
                      })}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min="8"
                      max="22"
                      step="1"
                      value={currentCodeSize}
                      onPointerDown={handleCodeSliderPointerDown}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        codeSizePreviewRef.current = val;
                        setCodeSizePreview(val);
                      }}
                      onKeyUp={() => {
                        if (codeSizePreviewRef.current !== null) {
                          const finalVal = codeSizePreviewRef.current;
                          codeSizePreviewRef.current = null;
                          handleCodeFontSizeChange(finalVal);
                          setCodeSizePreview(null);
                        }
                      }}
                      className="chatgpt-slider w-28 sm:w-36"
                      style={{
                        background: `linear-gradient(to right, var(--accent) 0%, var(--accent) ${codePct}%, var(--border) ${codePct}%, var(--border) 100%)`,
                      }}
                    />
                    <PixelNumberInput
                      value={currentCodeSize}
                      min={8}
                      max={22}
                      defaultValue={12}
                      onChange={(val) => {
                        codeSizePreviewRef.current = null;
                        handleCodeFontSizeChange(val);
                        setCodeSizePreview(null);
                      }}
                      onPreviewChange={(val) => {
                        codeSizePreviewRef.current = val;
                        setCodeSizePreview(val);
                      }}
                      ariaLabel={t('appearanceSection.codeFontSizeLabel', {
                        defaultValue: 'Rozmiar czcionki kodu',
                      })}
                    />
                  </div>
                </div>
              </div>

              {/* Card 4: Motion & Separate light/dark */}
              <div className="chatgpt-card">
                <div className="chatgpt-setting-row">
                  <div>
                    <div className="text-sm font-medium text-[var(--fg-heading)]">
                      {t('appearanceSection.reduceMotionLabel', {
                        defaultValue: 'Ogranicz ruch',
                      })}
                    </div>
                    <div className="text-xs text-[var(--fg-dim)] mt-0.5">
                      {t('appearanceSection.reduceMotionDesc', {
                        defaultValue: 'Ogranicz animacje lub dostosuj do systemu',
                      })}
                    </div>
                  </div>
                  <div className="chatgpt-segmented-control">
                    <button
                      type="button"
                      onClick={() => commitUi({ ...ui, reduce_motion: 'system' })}
                      className={`chatgpt-segmented-btn ${(ui.reduce_motion || 'system') === 'system' ? 'active' : ''}`}
                    >
                      {t('appearanceSection.motionSystem', { defaultValue: 'System' })}
                    </button>
                    <button
                      type="button"
                      onClick={() => commitUi({ ...ui, reduce_motion: 'enabled' })}
                      className={`chatgpt-segmented-btn ${ui.reduce_motion === 'enabled' ? 'active' : ''}`}
                    >
                      {t('appearanceSection.motionEnabled', { defaultValue: 'Włączone' })}
                    </button>
                    <button
                      type="button"
                      onClick={() => commitUi({ ...ui, reduce_motion: 'disabled' })}
                      className={`chatgpt-segmented-btn ${ui.reduce_motion === 'disabled' ? 'active' : ''}`}
                    >
                      {t('appearanceSection.motionDisabled', { defaultValue: 'Wył.' })}
                    </button>
                  </div>
                </div>

                <div className="chatgpt-setting-row">
                  <div>
                    <div className="text-sm font-medium text-[var(--fg-heading)]">
                      {t('appearanceSection.separateLightDarkLabel', {
                        defaultValue: 'Osobne ustawienia trybu jasnego i ciemnego',
                      })}
                    </div>
                    <div className="text-xs text-[var(--fg-dim)] mt-0.5">
                      {t('appearanceSection.separateLightDarkDesc', {
                        defaultValue: 'Wybierz dla każdego motyw, kolory i czcionkę',
                      })}
                    </div>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      className="switch-input"
                      checked={ui.separate_light_dark ?? false}
                      onChange={(e) => handleSeparateLightDarkChange(e.target.checked)}
                    />
                    <span className="switch-track" />
                  </label>
                </div>
              </div>

              {/* Card 5: Font styles, Translucent sidebar, Contrast */}
              <div className="chatgpt-card !overflow-visible relative z-30">
                <div className="chatgpt-setting-row is-compact">
                  <div className="text-sm font-medium text-[var(--fg-heading)]">
                    {t('appearanceSection.uiFontStyleLabel', {
                      defaultValue: 'Styl czcionki interfejsu',
                    })}
                  </div>
                  <FontStylePickerDropdown
                    value={ui.ui_font_style || 'normal'}
                    onChange={(val) => commitUi({ ...ui, ui_font_style: val })}
                    options={getStylesForFamily(ui.font_family || 'system', systemFontFamilies)}
                    fontFamily={ui.font_family || 'system'}
                    ariaLabel={t('appearanceSection.uiFontStyleLabel', {
                      defaultValue: 'Styl czcionki interfejsu',
                    })}
                  />
                </div>

                <div className="chatgpt-setting-row is-compact">
                  <div className="text-sm font-medium text-[var(--fg-heading)]">
                    {t('appearanceSection.contentFontLabel', {
                      defaultValue: 'Czcionka treści',
                    })}
                  </div>
                  <div className="flex items-center gap-2">
                    <FontPickerDropdown
                      value={ui.content_font || 'same_as_ui'}
                      onChange={handleContentFontChange}
                      systemFonts={systemFonts}
                      topOptions={[
                        {
                          label: t('appearanceSection.sameAsUiFont', {
                            defaultValue: 'Taka sama jak czcionka interfejsu',
                          }),
                          value: 'same_as_ui',
                        },
                        { label: 'System', value: 'system' },
                      ]}
                      ariaLabel={t('appearanceSection.contentFontLabel', {
                        defaultValue: 'Czcionka treści',
                      })}
                    />
                    <FontStylePickerDropdown
                      value={ui.content_font_style || 'normal'}
                      onChange={(val) => commitUi({ ...ui, content_font_style: val })}
                      options={getStylesForFamily(
                        ui.content_font === 'same_as_ui'
                          ? ui.font_family || 'system'
                          : ui.content_font || 'system',
                        systemFontFamilies
                      )}
                      fontFamily={
                        ui.content_font === 'same_as_ui'
                          ? ui.font_family || 'system'
                          : ui.content_font || 'system'
                      }
                      ariaLabel={t('appearanceSection.contentFontStyleAria', {
                        defaultValue: 'Styl czcionki treści',
                      })}
                    />
                  </div>
                </div>

                <div className="chatgpt-setting-row is-compact">
                  <div className="text-sm font-medium text-[var(--fg-heading)]">
                    {t('appearanceSection.codeFontLabel', {
                      defaultValue: 'Czcionka kodu',
                    })}
                  </div>
                  <div className="flex items-center gap-2">
                    <FontPickerDropdown
                      value={ui.code_font || 'system'}
                      onChange={handleCodeFontChange}
                      systemFonts={systemFonts}
                      topOptions={[
                        { label: 'System', value: 'system' },
                        { label: 'Consolas', value: 'Consolas' },
                        { label: 'Courier New', value: 'Courier New' },
                        { label: 'Cascadia Code', value: 'Cascadia Code' },
                      ]}
                      ariaLabel={t('appearanceSection.codeFontLabel', {
                        defaultValue: 'Czcionka kodu',
                      })}
                    />
                    <FontStylePickerDropdown
                      value={ui.code_font_style || 'normal'}
                      onChange={(val) => commitUi({ ...ui, code_font_style: val })}
                      options={getStylesForFamily(
                        ui.code_font || 'system',
                        systemFontFamilies
                      )}
                      fontFamily={ui.code_font || 'system'}
                      ariaLabel={t('appearanceSection.codeFontStyleAria', {
                        defaultValue: 'Styl czcionki kodu',
                      })}
                    />
                  </div>
                </div>

                <div className="chatgpt-setting-row is-compact">
                  <div className="text-sm font-medium text-[var(--fg-heading)]">
                    {t('appearanceSection.translucentSidebarLabel', {
                      defaultValue: 'Przezroczysty panel boczny',
                    })}
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      className="switch-input"
                      checked={ui.translucent_sidebar === true}
                      onChange={(e) =>
                        commitUi({ ...ui, translucent_sidebar: e.target.checked })
                      }
                    />
                    <span className="switch-track" />
                  </label>
                </div>

                <div className="chatgpt-setting-row is-compact">
                  <div className="text-sm font-medium text-[var(--fg-heading)]">
                    {t('appearanceSection.contrastLabel', { defaultValue: 'Kontrast' })}
                  </div>
                  <div className="flex items-center gap-3 w-52">
                    <input
                      type="range"
                      min="20"
                      max="100"
                      step="5"
                      value={contrastVal}
                      onChange={(e) => commitUi({ ...ui, contrast: Number(e.target.value) })}
                      className="chatgpt-slider flex-1"
                      style={{
                        background: `linear-gradient(to right, var(--accent) 0%, var(--accent) ${contrastPct}%, var(--border) ${contrastPct}%, var(--border) 100%)`,
                      }}
                    />
                    <span className="text-xs font-mono text-[var(--fg)] min-w-[24px] text-right">
                      {contrastVal}
                    </span>
                  </div>
                </div>
              </div>

              {/* Card 6: Sidebar Footer Shortcuts Visibility */}
              <div className="chatgpt-card">
                <div className="chatgpt-setting-row">
                  <div>
                    <div className="text-sm font-medium text-[var(--fg-heading)]">
                      {t('appearanceSection.sidebarFooterShortcutsLabel', {
                        defaultValue: 'Skróty w stopce panelu bocznego',
                      })}
                    </div>
                    <div className="text-xs text-[var(--fg-dim)] mt-0.5">
                      {t('appearanceSection.sidebarFooterShortcutsDesc', {
                        defaultValue:
                          'Pokaż szybki wybór języka, motywu i dziennika nad przyciskiem Ustawienia',
                      })}
                    </div>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      className="switch-input"
                      aria-label={t('appearanceSection.sidebarFooterShortcutsLabel', {
                        defaultValue: 'Skróty w stopce panelu bocznego',
                      })}
                      checked={
                        ui.sidebar_show_language !== false ||
                        ui.sidebar_show_theme_toggle !== false ||
                        ui.sidebar_show_logs !== false
                      }
                      onChange={(e) => {
                        const enabled = e.target.checked;
                        commitUi({
                          ...ui,
                          sidebar_show_language: enabled,
                          sidebar_show_theme_toggle: enabled,
                          sidebar_show_logs: enabled,
                        });
                      }}
                    />
                    <span className="switch-track" />
                  </label>
                </div>

                <div className="chatgpt-setting-row is-compact">
                  <div className="text-sm font-medium text-[var(--fg-heading)]">
                    {t('appearanceSection.sidebarShowLanguageLabel', {
                      defaultValue: 'Przełącznik języka aplikacji',
                    })}
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      className="switch-input"
                      aria-label={t('appearanceSection.sidebarShowLanguageLabel', {
                        defaultValue: 'Przełącznik języka aplikacji',
                      })}
                      checked={ui.sidebar_show_language !== false}
                      onChange={(e) =>
                        commitUi({ ...ui, sidebar_show_language: e.target.checked })
                      }
                    />
                    <span className="switch-track" />
                  </label>
                </div>

                <div className="chatgpt-setting-row is-compact">
                  <div className="text-sm font-medium text-[var(--fg-heading)]">
                    {t('appearanceSection.sidebarShowThemeToggleLabel', {
                      defaultValue: 'Przełącznik trybu jasny / ciemny',
                    })}
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      className="switch-input"
                      aria-label={t('appearanceSection.sidebarShowThemeToggleLabel', {
                        defaultValue: 'Przełącznik trybu jasny / ciemny',
                      })}
                      checked={ui.sidebar_show_theme_toggle !== false}
                      onChange={(e) =>
                        commitUi({ ...ui, sidebar_show_theme_toggle: e.target.checked })
                      }
                    />
                    <span className="switch-track" />
                  </label>
                </div>

                <div className="chatgpt-setting-row is-compact">
                  <div className="text-sm font-medium text-[var(--fg-heading)]">
                    {t('appearanceSection.sidebarShowLogsLabel', {
                      defaultValue: 'Przycisk Dziennika zdarzeń (Logi)',
                    })}
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      className="switch-input"
                      aria-label={t('appearanceSection.sidebarShowLogsLabel', {
                        defaultValue: 'Przycisk Dziennika zdarzeń (Logi)',
                      })}
                      checked={ui.sidebar_show_logs !== false}
                      onChange={(e) =>
                        commitUi({ ...ui, sidebar_show_logs: e.target.checked })
                      }
                    />
                    <span className="switch-track" />
                  </label>
                </div>
              </div>

              {extraAdvancedCards}
            </div>
          )}
        </div>
      </div>

      {extraCards}
    </div>
  );
};
