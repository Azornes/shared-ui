import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { THEME_PRESETS, getPresetPalette, type ThemePresetId } from '../utils/themeEngine.ts';
import { useDropdownPopover } from '../hooks/useDropdownPopover.ts';

export interface ThemePickerDropdownProps {
  currentPresetId: ThemePresetId;
  onSelectPreset: (presetId: ThemePresetId) => void;
  currentMode?: 'dark' | 'light';
}

export const ThemePickerDropdown: React.FC<ThemePickerDropdownProps> = ({
  currentPresetId,
  onSelectPreset,
  currentMode,
}) => {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const handleClearSearch = useCallback(() => setSearch(''), []);

  const { isOpen, openUpwards, containerRef, close, toggle } = useDropdownPopover({
    flipThreshold: 340,
    onClose: handleClearSearch,
  });

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 40);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const mode =
    currentMode ||
    (typeof document !== 'undefined' &&
    document.documentElement.getAttribute('data-theme') === 'light'
      ? 'light'
      : 'dark');

  const activePreset =
    THEME_PRESETS.find((p) => p.id === currentPresetId) || THEME_PRESETS[0];
  const activePalette = getPresetPalette(activePreset, mode);

  const filteredPresets = useMemo(() => {
    if (!search.trim()) return THEME_PRESETS;
    const q = search.trim().toLowerCase();
    return THEME_PRESETS.filter(
      (p) => p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q)
    );
  }, [search]);

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && filteredPresets.length > 0) {
      e.preventDefault();
      onSelectPreset(filteredPresets[0].id);
      close();
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative inline-block text-left ${isOpen ? 'z-[100]' : ''}`}
    >
      <button
        type="button"
        onClick={toggle}
        className="flex items-center gap-2 py-1.5 px-3 rounded-lg bg-[var(--control-bg)] border border-[var(--border)] hover:border-[var(--border-strong)] text-[var(--fg)] outline-none cursor-pointer transition-all shadow-2xs hover:bg-[var(--panel-hover)]"
        title={t('themePicker.selectThemeTitle', { defaultValue: 'Wybierz motyw aplikacji' })}
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        <span
          className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 border border-black/20 shadow-xs"
          style={{
            backgroundColor: activePalette.cardBg || activePalette.bg,
            color: activePalette.accent,
          }}
        >
          Aa
        </span>

        <span className="text-xs font-medium max-w-[150px] truncate">
          {activePreset.name.split(' (')[0]}
        </span>

        <ChevronDown
          size={13}
          className={`text-[var(--fg-dim)] transition-transform duration-150 shrink-0 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          className={`absolute right-0 ${
            openUpwards ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
          } z-[100] min-w-[240px] max-w-[280px] max-h-[380px] bg-[var(--topbar-bg)] border border-[var(--border)] rounded-xl shadow-2xl p-1.5 animate-in fade-in zoom-in-95 duration-100 flex flex-col gap-1`}
          style={{
            boxShadow: '0 14px 34px rgba(0,0,0,0.45), 0 3px 8px rgba(0,0,0,0.25)',
          }}
        >
          <div className="px-1 pt-0.5 pb-1 shrink-0">
            <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-[var(--control-bg)] border border-[var(--border)] text-[var(--fg)] text-xs focus-within:border-[var(--accent)] transition-colors">
              <Search size={12} className="text-[var(--fg-dim)] shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder={t('themePicker.searchPlaceholder', { defaultValue: 'Szukaj motywu...' })}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                className="w-full bg-transparent border-none outline-none text-xs text-[var(--fg)] placeholder:text-[var(--fg-dim)]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    searchInputRef.current?.focus();
                  }}
                  className="text-[var(--fg-dim)] hover:text-[var(--fg)] cursor-pointer shrink-0"
                  title={t('themePicker.clearSearch', { defaultValue: 'Wyczyść wyszukiwanie' })}
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>

          <div className="overflow-y-auto flex-1 flex flex-col gap-0.5 custom-scrollbar pr-0.5">
            {filteredPresets.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-[var(--fg-dim)]">
                {t('themePicker.noMatches', { query: search, defaultValue: `Brak motywów pasujących do „${search}”` })}
              </div>
            ) : (
              filteredPresets.map((preset) => {
                const isSelected = preset.id === currentPresetId;
                const pal = getPresetPalette(preset, mode);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onSelectPreset(preset.id);
                      close();
                    }}
                    className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer text-left ${
                      isSelected
                        ? 'bg-[var(--accent)]/15 text-[var(--accent)] font-semibold'
                        : 'text-[var(--fg)] hover:bg-[var(--panel-hover)]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 border border-black/20 shadow-xs"
                        style={{
                          backgroundColor: pal.cardBg || pal.bg,
                          color: pal.accent,
                        }}
                      >
                        Aa
                      </span>
                      <span className="truncate">{preset.name.split(' (')[0]}</span>
                    </div>
                    {isSelected && (
                      <Check size={14} className="text-[var(--accent)] shrink-0" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
