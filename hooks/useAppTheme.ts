import { useCallback, useEffect, useState } from 'react';
import type { UiSettings } from '../types/index.ts';
import {
  THEME_PRESETS,
  applyThemeToDom,
  getPresetPalette,
  type ThemePresetId,
} from '../utils/themeEngine.ts';

export interface UseAppThemeOptions<TUi extends Partial<UiSettings> = UiSettings> {
  /** Current UiSettings slice from app settings */
  ui?: TUi | null;
  /** Prefix for localStorage keys (e.g. 'ocr_' -> 'ocr_theme', 'ocr_ui_scale') */
  storagePrefix?: string;
  /** Default fallback preset ID when toggling theme (default: 'visiglot') */
  defaultPresetId?: ThemePresetId;
  /** Fallback theme mode when nothing is saved yet (default: 'dark') */
  defaultTheme?: 'dark' | 'light';
  /** Callback invoked with the updated UiSettings object when toggleTheme is called */
  onUpdateUi?: (nextUi: TUi) => void;
}

export interface UseAppThemeResult<TUi extends Partial<UiSettings> = UiSettings> {
  /** Resolved concrete theme currently active on the DOM */
  resolvedTheme: 'dark' | 'light';
  /** Current scaling percentage string (e.g. '100%') */
  scaling: string;
  /** Flips light <-> dark, applies palette to DOM, and invokes onUpdateUi */
  toggleTheme: () => TUi;
}

function readStoredTheme(key: string, fallback: 'dark' | 'light'): 'dark' | 'light' {
  if (typeof window === 'undefined') return fallback;
  try {
    const saved = window.localStorage.getItem(key);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage access errors
  }
  return fallback;
}

function readStoredScale(key: string): string {
  if (typeof window === 'undefined') return '100%';
  try {
    return window.localStorage.getItem(key) || '100%';
  } catch {
    return '100%';
  }
}

function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function useAppTheme<TUi extends Partial<UiSettings> = UiSettings>({
  ui,
  storagePrefix = 'app_',
  defaultPresetId = 'visiglot',
  defaultTheme = 'dark',
  onUpdateUi,
}: UseAppThemeOptions<TUi> = {}): UseAppThemeResult<TUi> {
  const themeStorageKey = `${storagePrefix}theme`;
  const scaleStorageKey = `${storagePrefix}ui_scale`;

  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    getSystemPrefersDark()
  );
  const [fallbackTheme, setFallbackTheme] = useState<'dark' | 'light'>(() =>
    readStoredTheme(themeStorageKey, defaultTheme)
  );
  const [fallbackScale] = useState<string>(() => readStoredScale(scaleStorageKey));

  // Subscribe to OS theme changes while in 'system' mode
  useEffect(() => {
    if (ui?.theme !== 'system') return;
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = (event: MediaQueryListEvent) => {
      setSystemPrefersDark(event.matches);
      applyThemeToDom(ui);
    };
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, [ui]);

  const resolvedTheme: 'dark' | 'light' =
    ui?.theme === 'light' || ui?.theme === 'dark'
      ? ui.theme
      : ui?.theme === 'system'
        ? systemPrefersDark
          ? 'dark'
          : 'light'
        : fallbackTheme;

  const scaling = ui?.scaling || fallbackScale || '100%';

  // Apply data-theme attribute & persist resolved theme
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', resolvedTheme);
      document.body.setAttribute('data-theme', resolvedTheme);
    }
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(themeStorageKey, resolvedTheme);
      } catch {
        // Ignore storage errors
      }
    }
  }, [resolvedTheme, themeStorageKey]);

  // Apply zoom scaling & persist
  useEffect(() => {
    const raw = scaling || '100%';
    if (typeof document !== 'undefined') {
      const parsed = parseFloat(raw);
      if (!Number.isNaN(parsed) && parsed >= 50 && parsed <= 250) {
        document.documentElement.style.zoom = `${parsed / 100}`;
      } else {
        document.documentElement.style.zoom = '1';
      }
    }
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(scaleStorageKey, raw);
      } catch {
        // Ignore storage errors
      }
    }
  }, [scaling, scaleStorageKey]);

  // Apply full theme tokens to DOM on mount and whenever ui changes
  useEffect(() => {
    applyThemeToDom(ui ?? undefined);
  }, [ui]);

  const toggleTheme = useCallback((): TUi => {
    const nextTheme: 'dark' | 'light' = resolvedTheme === 'dark' ? 'light' : 'dark';
    setFallbackTheme(nextTheme);

    const activePresetId = (ui?.theme_preset as ThemePresetId) || defaultPresetId;
    const preset = THEME_PRESETS.find((p) => p.id === activePresetId) || THEME_PRESETS[0];
    const palette = getPresetPalette(preset, nextTheme);

    const baseUi = {
      theme: nextTheme,
      scaling: ui?.scaling || scaling || '100%',
      ...(ui ?? {}),
    };

    const updatedUi = (
      ui?.separate_light_dark
        ? {
            ...baseUi,
            theme: nextTheme,
          }
        : {
            ...baseUi,
            theme: nextTheme,
            theme_preset: activePresetId,
            accent_color: palette.accent,
            bg_color: palette.bg,
            fg_color: palette.fgHeading,
          }
    ) as TUi;

    applyThemeToDom(updatedUi);
    onUpdateUi?.(updatedUi);
    return updatedUi;
  }, [defaultPresetId, onUpdateUi, resolvedTheme, scaling, ui]);

  return {
    resolvedTheme,
    scaling,
    toggleTheme,
  };
}
