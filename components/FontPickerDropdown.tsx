import React, { useState, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useDropdownPopover } from '../hooks/useDropdownPopover.ts';

export interface FontOption {
  label: string;
  value: string;
}

export interface FontPickerDropdownProps {
  value: string;
  onChange: (val: string) => void;
  systemFonts?: string[];
  topOptions?: FontOption[];
  ariaLabel?: string;
  disabled?: boolean;
}

export const FontPickerDropdown: React.FC<FontPickerDropdownProps> = ({
  value,
  onChange,
  systemFonts = [],
  topOptions = [{ label: 'System', value: 'system' }],
  ariaLabel,
  disabled = false,
}) => {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const handleClearSearch = useCallback(() => setSearch(''), []);

  const { isOpen, coords, containerRef, menuRef, close, toggle } = useDropdownPopover({
    flipThreshold: 300,
    portal: true,
    offset: 6,
    minRight: 12,
    minHeight: 160,
    maxMenuHeight: 380,
    closeOnScrollOrResize: true,
    disabled,
    onClose: handleClearSearch,
  });

  const currentLabel = useMemo(() => {
    const matchedTop = topOptions.find((o) => o.value === value);
    if (matchedTop) return matchedTop.label;
    if (value && value !== 'system') return value;
    return topOptions[0]?.label || 'System';
  }, [value, topOptions]);

  const filteredFonts = useMemo(() => {
    if (!search.trim()) return systemFonts;
    const q = search.toLowerCase();
    return systemFonts.filter((f) => f.toLowerCase().includes(q));
  }, [systemFonts, search]);

  const effectiveAriaLabel =
    ariaLabel || t('themePicker.chooseFontAria', { defaultValue: 'Wybierz czcionkę' });

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <button
        type="button"
        disabled={disabled}
        onClick={toggle}
        className={`flex items-center justify-between gap-2 py-1.5 px-3 rounded-lg border text-xs font-medium min-w-[120px] max-w-[340px] outline-none transition-all shadow-2xs ${
          disabled
            ? 'bg-[var(--control-bg)]/40 border-[var(--border)]/50 text-[var(--fg-dim)] opacity-50 cursor-not-allowed select-none'
            : 'bg-[var(--control-bg)] border-[var(--border)] hover:border-[var(--border-strong)] text-[var(--fg)] cursor-pointer hover:bg-[var(--panel-hover)]'
        }`}
        title={effectiveAriaLabel}
        aria-haspopup="true"
        aria-expanded={isOpen}
        aria-disabled={disabled}
      >
        <span className="truncate max-w-[300px]">{currentLabel}</span>
        <ChevronDown
          size={13}
          className={`shrink-0 transition-transform duration-150 ${
            disabled
              ? 'text-[var(--fg-dim)]/40'
              : `text-[var(--fg-dim)] ${isOpen ? 'rotate-180' : ''}`
          }`}
        />
      </button>

      {isOpen &&
        !disabled &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            className={`fixed ${
              coords.openUpwards ? '-translate-y-full' : ''
            } z-[99999] min-w-[280px] max-w-[360px] bg-[var(--topbar-bg)] border border-[var(--border)] rounded-xl shadow-2xl p-1.5 animate-in fade-in zoom-in-95 duration-100 flex flex-col`}
            style={{
              top: coords.top,
              right: coords.right,
              maxHeight: coords.maxHeight,
              boxShadow: '0 16px 40px rgba(0,0,0,0.55), 0 4px 14px rgba(0,0,0,0.3)',
            }}
          >
            <div className="flex flex-col gap-0.5 shrink-0">
              {topOptions.map((opt) => {
                const isSelected = value === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      close();
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer text-left ${
                      isSelected
                        ? 'bg-[var(--accent)]/15 text-[var(--accent)] font-semibold'
                        : 'text-[var(--fg)] hover:bg-[var(--panel-hover)]'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && (
                      <Check size={14} className="text-[var(--accent)] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {systemFonts.length > 0 && (
              <>
                <div className="my-1 border-t border-[var(--border)]/40 shrink-0" />

                {systemFonts.length > 15 && (
                  <div className="px-1.5 pb-1 shrink-0">
                    <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-[var(--control-bg)] border border-[var(--border)] text-[var(--fg)] text-xs focus-within:border-[var(--accent)] transition-colors">
                      <Search size={12} className="text-[var(--fg-dim)] shrink-0" />
                      <input
                        type="text"
                        placeholder={t('themePicker.searchFontPlaceholder', { defaultValue: 'Szukaj czcionki...' })}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full bg-transparent border-none outline-none text-xs text-[var(--fg)] placeholder:text-[var(--fg-dim)]"
                        autoFocus
                      />
                      {search && (
                        <button
                          type="button"
                          onClick={() => setSearch('')}
                          className="text-[var(--fg-dim)] hover:text-[var(--fg)] cursor-pointer shrink-0"
                          title={t('themePicker.clearSearch', { defaultValue: 'Wyczyść wyszukiwanie' })}
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex-1 overflow-y-auto min-h-0 flex flex-col gap-0.5 pr-0.5 custom-scrollbar">
                  {filteredFonts.length === 0 ? (
                    <div className="px-2.5 py-2 text-xs text-[var(--fg-dim)] text-center">
                      {t('themePicker.noResults', { defaultValue: 'Brak wyników' })}
                    </div>
                  ) : (
                    filteredFonts.map((font) => {
                      const isSelected = value === font;
                      return (
                        <button
                          key={font}
                          type="button"
                          onClick={() => {
                            onChange(font);
                            close();
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer text-left shrink-0 ${
                            isSelected
                              ? 'bg-[var(--accent)]/15 text-[var(--accent)] font-semibold'
                              : 'text-[var(--fg)] hover:bg-[var(--panel-hover)]'
                          }`}
                          style={{ fontFamily: `"${font}", sans-serif` }}
                        >
                          <span className="truncate">{font}</span>
                          {isSelected && (
                            <Check size={14} className="text-[var(--accent)] shrink-0" />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </>
            )}
          </div>,
          document.body
        )}
    </div>
  );
};

export interface FontStyleOption {
  label: string;
  value: string;
  weight?: number;
  style?: string;
}

export interface FontStylePickerDropdownProps {
  value: string;
  onChange: (val: string) => void;
  options: FontStyleOption[];
  fontFamily?: string;
  ariaLabel?: string;
  disabled?: boolean;
}

export const FontStylePickerDropdown: React.FC<FontStylePickerDropdownProps> = ({
  value,
  onChange,
  options,
  fontFamily,
  ariaLabel,
  disabled = false,
}) => {
  const { t } = useTranslation();
  const isDisabled = disabled || options.length <= 1;

  const { isOpen, coords, containerRef, menuRef, close, toggle } = useDropdownPopover({
    flipThreshold: 220,
    portal: true,
    offset: 6,
    minRight: 12,
    minHeight: 120,
    maxMenuHeight: 300,
    closeOnScrollOrResize: true,
    disabled: isDisabled,
  });

  const currentOption =
    options.find(
      (o) =>
        o.value.toLowerCase() === value.toLowerCase() ||
        o.label.toLowerCase() === value.toLowerCase()
    ) || options[0];

  const effectiveFontFamily =
    fontFamily && fontFamily !== 'system' ? `"${fontFamily}", sans-serif` : undefined;

  const baseAriaLabel =
    ariaLabel || t('themePicker.chooseFontStyleAria', { defaultValue: 'Wybierz styl czcionki' });
  const tooltipText =
    isDisabled && options.length <= 1
      ? `${baseAriaLabel} (${t('themePicker.singleStyleHint', { defaultValue: 'dostępny tylko jeden styl dla tej czcionki' })})`
      : baseAriaLabel;

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <button
        type="button"
        disabled={isDisabled}
        onClick={toggle}
        className={`flex items-center justify-between gap-2 py-1.5 px-3 rounded-lg border text-xs font-medium min-w-[95px] outline-none transition-all shadow-2xs ${
          isDisabled
            ? 'bg-[var(--control-bg)]/40 border-[var(--border)]/50 text-[var(--fg-dim)] opacity-50 cursor-not-allowed select-none'
            : 'bg-[var(--control-bg)] border-[var(--border)] hover:border-[var(--border-strong)] text-[var(--fg)] cursor-pointer hover:bg-[var(--panel-hover)]'
        }`}
        style={{
          fontFamily: effectiveFontFamily,
          fontWeight: currentOption?.weight,
          fontStyle: currentOption?.style as React.CSSProperties['fontStyle'],
        }}
        title={tooltipText}
        aria-haspopup="true"
        aria-expanded={isOpen}
        aria-disabled={isDisabled}
      >
        <span className="truncate">{currentOption?.label || value || 'Regular'}</span>
        <ChevronDown
          size={13}
          className={`shrink-0 transition-transform duration-150 ${
            isDisabled
              ? 'text-[var(--fg-dim)]/40'
              : `text-[var(--fg-dim)] ${isOpen ? 'rotate-180' : ''}`
          }`}
        />
      </button>

      {isOpen &&
        !isDisabled &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            className={`fixed ${
              coords.openUpwards ? '-translate-y-full' : ''
            } z-[99999] min-w-[130px] max-w-[220px] bg-[var(--topbar-bg)] border border-[var(--border)] rounded-xl shadow-2xl p-1.5 animate-in fade-in zoom-in-95 duration-100 flex flex-col gap-0.5 overflow-y-auto custom-scrollbar`}
            style={{
              top: coords.top,
              right: coords.right,
              maxHeight: coords.maxHeight,
              boxShadow: '0 16px 40px rgba(0,0,0,0.55), 0 4px 14px rgba(0,0,0,0.3)',
            }}
          >
            {options.map((opt) => {
              const isSelected =
                currentOption?.value.toLowerCase() === opt.value.toLowerCase() ||
                currentOption?.label.toLowerCase() === opt.label.toLowerCase();
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    close();
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer text-left shrink-0 ${
                    isSelected
                      ? 'bg-[var(--accent)]/15 text-[var(--accent)] font-semibold'
                      : 'text-[var(--fg)] hover:bg-[var(--panel-hover)]'
                  }`}
                  style={{
                    fontFamily: effectiveFontFamily,
                    fontWeight: opt.weight,
                    fontStyle: opt.style as React.CSSProperties['fontStyle'],
                  }}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && (
                    <Check size={14} className="text-[var(--accent)] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
};
