import React, { useRef } from 'react';
import { Check, ChevronDown, Palette } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useDropdownPopover } from '../hooks/useDropdownPopover.ts';

export interface ColorPresetOption {
  label: string;
  labelKey?: string;
  value: string;
}

export interface ColorPresetDropdownProps {
  value: string;
  onChange: (val: string) => void;
  presets: ColorPresetOption[];
  onCustomClick?: (initialColor?: string) => void;
  customOptionLabel?: string;
  ariaLabel?: string;
  title?: string;
}

export const ColorPresetDropdown: React.FC<ColorPresetDropdownProps> = ({
  value,
  onChange,
  presets,
  onCustomClick,
  customOptionLabel,
  ariaLabel,
  title,
}) => {
  const { t } = useTranslation();
  const colorInputRef = useRef<HTMLInputElement>(null);
  const { isOpen, openUpwards, containerRef, close, toggle } = useDropdownPopover({
    flipThreshold: 320,
  });

  const normalizedPickerValue = /^#[0-9a-fA-F]{6}$/.test(value) ? value : '#000000';

  const triggerCustomPicker = (initialColor?: string) => {
    if (onCustomClick) {
      onCustomClick(initialColor);
      return;
    }
    const candidate = initialColor && /^#[0-9a-fA-F]{6}$/.test(initialColor)
      ? initialColor
      : normalizedPickerValue;
    if (colorInputRef.current) {
      colorInputRef.current.value = candidate;
      colorInputRef.current.click();
    }
  };

  const matchedPreset = presets.find(
    (p) => p.value.toLowerCase() === value.toLowerCase()
  );

  const resolvePresetLabel = (preset: ColorPresetOption) =>
    preset.labelKey ? t(preset.labelKey, { defaultValue: preset.label }) : preset.label;

  const effectiveAriaLabel =
    ariaLabel || t('themePicker.chooseColorAria', { defaultValue: 'Wybierz kolor' });
  const displayLabel = matchedPreset
    ? resolvePresetLabel(matchedPreset)
    : customOptionLabel || t('themePicker.custom', { defaultValue: 'Własny' });

  return (
    <div
      ref={containerRef}
      className={`relative inline-block text-left ${isOpen ? 'z-[100]' : ''}`}
    >
      {!onCustomClick && (
        <input
          ref={colorInputRef}
          type="color"
          value={normalizedPickerValue}
          onChange={(e) => onChange(e.target.value)}
          className="sr-only"
          aria-hidden="true"
          tabIndex={-1}
        />
      )}
      <button
        type="button"
        onClick={toggle}
        className="flex items-center gap-2 py-1.5 px-3 rounded-lg bg-[var(--control-bg)] border border-[var(--border)] hover:border-[var(--border-strong)] text-[var(--fg)] outline-none cursor-pointer transition-all shadow-2xs hover:bg-[var(--panel-hover)] text-xs"
        title={title || effectiveAriaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <span
          onClick={(e) => {
            e.stopPropagation();
            triggerCustomPicker(value);
          }}
          title={t('themePicker.openPaletteTitle', { defaultValue: 'Kliknij, aby otworzyć paletę kolorów' })}
          className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/25 dark:border-white/25 shadow-xs transition-transform hover:scale-125 cursor-pointer"
          style={{ backgroundColor: value }}
        />

        <span className="text-xs font-medium max-w-[170px] truncate">
          {displayLabel}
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
          } z-[100] min-w-[230px] max-h-[380px] overflow-y-auto bg-[var(--topbar-bg)] border border-[var(--border)] rounded-xl shadow-2xl p-1.5 animate-in fade-in zoom-in-95 duration-100 flex flex-col gap-0.5 custom-scrollbar`}
          style={{
            boxShadow: '0 14px 34px rgba(0,0,0,0.45), 0 3px 8px rgba(0,0,0,0.25)',
          }}
          role="listbox"
        >
          {presets.map((preset) => {
            const isSelected = preset.value.toLowerCase() === value.toLowerCase();
            return (
              <button
                key={preset.value}
                type="button"
                onClick={() => {
                  onChange(preset.value);
                  close();
                }}
                className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer text-left ${
                  isSelected
                    ? 'bg-[var(--accent)]/15 text-[var(--accent)] font-semibold'
                    : 'text-[var(--fg)] hover:bg-[var(--panel-hover)]'
                }`}
                role="option"
                aria-selected={isSelected}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      onChange(preset.value);
                      close();
                      triggerCustomPicker(preset.value);
                    }}
                    title={t('themePicker.openColorPaletteTooltip', { defaultValue: 'Kliknij, aby otworzyć paletę kolorów dla tego koloru' })}
                    className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/25 dark:border-white/25 shadow-xs transition-transform hover:scale-125 cursor-pointer"
                    style={{ backgroundColor: preset.value }}
                  />
                  <span className="truncate">{resolvePresetLabel(preset)}</span>
                </div>
                {isSelected && (
                  <Check size={14} className="text-[var(--accent)] shrink-0" />
                )}
              </button>
            );
          })}

          {!matchedPreset && (
            <button
              type="button"
              onClick={close}
              className="w-full flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent)]/15 text-[var(--accent)] font-semibold cursor-pointer text-left"
              role="option"
              aria-selected={true}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  onClick={(e) => {
                    e.stopPropagation();
                    close();
                    triggerCustomPicker(value);
                  }}
                  title={t('themePicker.openPaletteTitle', { defaultValue: 'Kliknij, aby otworzyć paletę kolorów' })}
                  className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/25 dark:border-white/25 shadow-xs transition-transform hover:scale-125 cursor-pointer"
                  style={{ backgroundColor: value }}
                />
                <span className="truncate">{displayLabel}</span>
              </div>
              <Check size={14} className="text-[var(--accent)] shrink-0" />
            </button>
          )}

          <div className="my-1 border-t border-[var(--border)]" />

          <button
            type="button"
            onClick={() => {
              close();
              triggerCustomPicker(value);
            }}
            className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[var(--fg-dim)] hover:text-[var(--fg)] hover:bg-[var(--panel-hover)] transition-colors cursor-pointer text-left"
          >
            <Palette size={14} className="text-[var(--fg-dim)] shrink-0" />
            <span>{t('themePicker.chooseFromPalette', { defaultValue: 'Wybierz z palety...' })}</span>
          </button>
        </div>
      )}
    </div>
  );
};
