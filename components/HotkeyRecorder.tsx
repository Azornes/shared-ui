import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Keyboard,
  RotateCcw,
  X,
  Check,
  AlertTriangle,
  Edit2,
  Radio,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  canonicalizeShortcut,
  formatShortcutForDisplay,
  getPolishDiacriticConflict,
  recordShortcutFromEvent,
  isModifierKey,
} from '../utils/shortcutHelper.ts';

export interface HotkeyRecorderProps {
  /** The currently configured shortcut string (e.g. "Control+Alt+Q") */
  value: string;
  /** Callback fired when the shortcut is updated */
  onChange: (newValue: string) => void;
  /** Optional factory default shortcut for easy 1-click restore */
  defaultValue?: string;
  /** Accessible / tooltip label describing this shortcut */
  label?: string;
  /** Whether the control is disabled */
  disabled?: boolean;
  /** Optional width utility classes for vertical column alignment (default: 'w-[16.5rem] max-w-full') */
  widthClassName?: string;
  /** Custom extra styling classes */
  className?: string;
}

export const HotkeyRecorder: React.FC<HotkeyRecorderProps> = ({
  value,
  onChange,
  defaultValue,
  label,
  disabled = false,
  widthClassName = 'w-[16.5rem] max-w-full',
  className = '',
}) => {
  const { t } = useTranslation();
  const [isListening, setIsListening] = useState(false);
  const [isManualEdit, setIsManualEdit] = useState(false);
  const [prevValue, setPrevValue] = useState(value);
  const [manualText, setManualText] = useState(value);
  const [heldModifiers, setHeldModifiers] = useState<string[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const manualInputRef = useRef<HTMLInputElement>(null);

  if (value !== prevValue) {
    setPrevValue(value);
    setManualText(value);
  }

  useEffect(() => {
    if (isManualEdit && manualInputRef.current) {
      manualInputRef.current.focus();
      manualInputRef.current.select();
    }
  }, [isManualEdit]);

  useEffect(() => {
    if (isListening && containerRef.current) {
      containerRef.current.focus();
    }
  }, [isListening]);

  const conflict = getPolishDiacriticConflict(value);

  const stopListening = useCallback(() => {
    setIsListening(false);
    setHeldModifiers([]);
    setValidationError(null);
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (!isListening || disabled) return;

      e.preventDefault();
      e.stopPropagation();

      if (e.key === 'Escape') {
        stopListening();
        return;
      }

      if (
        (e.key === 'Backspace' || e.key === 'Delete') &&
        !e.ctrlKey &&
        !e.altKey &&
        !e.shiftKey &&
        !e.metaKey
      ) {
        onChange('');
        stopListening();
        setJustSaved(true);
        setTimeout(() => setJustSaved(false), 800);
        return;
      }

      if (isModifierKey(e.key)) {
        const mods: string[] = [];
        if (e.ctrlKey) mods.push('Control');
        if (e.altKey) mods.push('Alt');
        if (e.shiftKey) mods.push('Shift');
        if (e.metaKey) mods.push('Super');
        setHeldModifiers(mods);
        setValidationError(null);
        return;
      }

      const result = recordShortcutFromEvent({
        key: e.key,
        code: e.code,
        ctrlKey: e.ctrlKey,
        altKey: e.altKey,
        shiftKey: e.shiftKey,
        metaKey: e.metaKey,
      });

      if (result.error) {
        setValidationError(result.error);
        return;
      }

      if (result.shortcut) {
        onChange(result.shortcut);
        stopListening();
        setJustSaved(true);
        setTimeout(() => setJustSaved(false), 1000);
      }
    },
    [isListening, disabled, onChange, stopListening]
  );

  const handleKeyUp = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (!isListening) return;

      const mods: string[] = [];
      if (e.ctrlKey) mods.push('Control');
      if (e.altKey) mods.push('Alt');
      if (e.shiftKey) mods.push('Shift');
      if (e.metaKey) mods.push('Super');
      setHeldModifiers(mods);
    },
    [isListening]
  );

  const handleManualSubmit = () => {
    const canonical = canonicalizeShortcut(manualText);
    onChange(canonical);
    setIsManualEdit(false);
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 800);
  };

  const handleResetDefault = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (defaultValue) {
      onChange(defaultValue);
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 800);
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 800);
  };

  const toggleManualEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isListening) stopListening();
    setManualText(value);
    setIsManualEdit((prev) => !prev);
  };

  const displayParts = formatShortcutForDisplay(value);
  const heldDisplayParts = formatShortcutForDisplay(heldModifiers.join('+'));

  return (
    <div className={`relative flex flex-col gap-1.5 ${widthClassName} ${className}`.trim()}>
      {isManualEdit ? (
        <div className="flex items-center gap-1.5 w-full">
          <input
            ref={manualInputRef}
            type="text"
            value={manualText}
            onChange={(e) => setManualText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleManualSubmit();
              if (e.key === 'Escape') setIsManualEdit(false);
            }}
            placeholder={t('hotkey.manualPlaceholder', { defaultValue: 'np. Control+Alt+Q' })}
            className="form-input font-mono text-xs flex-1 min-w-0 text-center py-1.5 px-2 bg-[var(--control-bg)] border border-[var(--border)] rounded-md text-[var(--fg)] focus:border-[var(--accent)] outline-none"
          />
          <button
            type="button"
            onClick={handleManualSubmit}
            title={t('common.apply', { defaultValue: 'Zastosuj' })}
            className="p-1.5 rounded-md bg-[var(--accent)] text-white hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Check size={14} />
          </button>
          <button
            type="button"
            onClick={() => setIsManualEdit(false)}
            title={t('common.cancel', { defaultValue: 'Anuluj' })}
            className="p-1.5 rounded-md bg-[var(--control-bg)] text-[var(--fg-dim)] hover:text-[var(--fg)] border border-[var(--border)] transition-colors cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      ) : (
        <div
          ref={containerRef}
          tabIndex={disabled ? -1 : 0}
          role="button"
          aria-label={label || t('hotkey.hint', { defaultValue: 'Skrót globalny' })}
          onClick={() => {
            if (!disabled && !isListening) {
              setIsListening(true);
              setValidationError(null);
            }
          }}
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyUp}
          onBlur={() => {
            if (isListening) {
              stopListening();
            }
          }}
          className={`group relative flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg border text-xs select-none transition-all outline-none w-full ${
            disabled
              ? 'opacity-50 cursor-not-allowed bg-[var(--control-bg)]/40 border-[var(--border)]'
              : isListening
              ? 'bg-[var(--accent)]/10 border-[var(--accent)] ring-2 ring-[var(--accent)]/30 cursor-pointer shadow-sm'
              : justSaved
              ? 'bg-emerald-500/10 border-emerald-500/60 cursor-pointer'
              : 'bg-[var(--control-bg)] border-[var(--border)] hover:border-[var(--accent)]/70 hover:bg-[var(--panel-hover)] cursor-pointer'
          }`}
        >
          <div className="flex items-center gap-2 min-h-[24px] min-w-0 flex-1 overflow-hidden">
            {isListening ? (
              <div className="flex items-center gap-1.5 min-w-0 text-[var(--accent)] font-medium animate-pulse">
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--accent)] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--accent)]" />
                </span>
                <Radio size={13} className="shrink-0" />
                {heldDisplayParts.length > 0 ? (
                  <div dir="ltr" className="flex items-center gap-1 min-w-0 overflow-hidden">
                    {heldDisplayParts.map((mod, idx) => (
                      <React.Fragment key={idx}>
                        <kbd className="px-1.5 py-0.5 text-[10px] font-mono font-semibold whitespace-nowrap shrink-0 bg-[var(--accent)]/20 text-[var(--accent)] border border-[var(--accent)]/40 rounded shadow-2xs">
                          {mod}
                        </kbd>
                        <span className="text-[10px] text-[var(--accent)]/60 shrink-0">+</span>
                      </React.Fragment>
                    ))}
                    <span className="text-[10px] text-[var(--accent)] font-semibold tracking-wider shrink-0">
                      ...
                    </span>
                  </div>
                ) : (
                  <span className="text-[11px] text-[var(--accent)] font-medium truncate">
                    {t('hotkey.recordPrompt', { defaultValue: 'Wciśnij kombinację klawiszy...' })}
                  </span>
                )}
              </div>
            ) : displayParts.length > 0 ? (
              <div className="flex items-center gap-1 min-w-0">
                <Keyboard
                  size={14}
                  className="text-[var(--fg-dim)] group-hover:text-[var(--accent)] transition-colors shrink-0 me-1"
                />
                <div dir="ltr" className="flex items-center gap-1 min-w-0 overflow-hidden">
                  {displayParts.map((keyLabel, idx) => (
                    <React.Fragment key={idx}>
                      <kbd className="px-1.5 py-0.5 text-[11px] font-mono font-semibold whitespace-nowrap shrink-0 bg-[var(--bg)] text-[var(--fg-heading)] border border-[var(--border)] rounded shadow-2xs group-hover:border-[var(--accent)]/40 transition-colors">
                        {keyLabel}
                      </kbd>
                      {idx < displayParts.length - 1 && (
                        <span className="text-[10px] text-[var(--fg-dim)] font-bold shrink-0">
                          +
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 min-w-0 text-[var(--fg-dim)] italic text-[11px]">
                <Keyboard size={13} className="shrink-0 opacity-70" />
                <span className="truncate">
                  {t('hotkey.noShortcut', { defaultValue: 'Brak skrótu (kliknij, aby ustawić)' })}
                </span>
              </div>
            )}
          </div>

          {!disabled && (
            <div className="flex items-center gap-1 shrink-0 ms-1">
              {isListening ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    stopListening();
                  }}
                  title={t('hotkey.cancelHint', { defaultValue: 'Esc: Anuluj | Backspace: Wyczyść' })}
                  className="p-1 rounded text-[var(--fg-dim)] hover:text-[var(--fg)] hover:bg-[var(--control-bg)] transition-colors cursor-pointer"
                >
                  <X size={13} />
                </button>
              ) : (
                <>
                  {defaultValue && value !== defaultValue && (
                    <button
                      type="button"
                      onClick={handleResetDefault}
                      title={`${t('hotkey.resetDefault', { defaultValue: 'Przywróć domyślny skrót' })} (${defaultValue})`}
                      className="p-1 rounded text-[var(--fg-dim)] hover:text-[var(--accent)] hover:bg-[var(--panel-hover)] transition-colors cursor-pointer"
                    >
                      <RotateCcw size={12} />
                    </button>
                  )}
                  {value && (
                    <button
                      type="button"
                      onClick={handleClear}
                      title={t('hotkey.clearShortcut', { defaultValue: 'Wyczyść skrót' })}
                      className="p-1 rounded text-[var(--fg-dim)] hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer opacity-70 group-hover:opacity-100"
                    >
                      <X size={12} />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={toggleManualEdit}
                    title={t('hotkey.manualEdit', { defaultValue: 'Edytuj ręcznie' })}
                    className="p-1 rounded text-[var(--fg-dim)] hover:text-[var(--accent)] hover:bg-[var(--panel-hover)] transition-colors cursor-pointer opacity-70 group-hover:opacity-100"
                  >
                    <Edit2 size={12} />
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {isListening && (
        <div className="text-[10px] text-[var(--fg-dim)] flex items-center justify-between px-1">
          <span>{t('hotkey.cancelHint', { defaultValue: 'Esc: Anuluj | Backspace: Wyczyść' })}</span>
          <span className="text-[var(--accent)] font-medium">
            {t('hotkey.recording', { defaultValue: 'Nasłuchiwanie...' })}
          </span>
        </div>
      )}

      {validationError && (
        <div className="text-[11px] text-amber-400/95 flex items-center gap-1 px-1 font-medium animate-fadeIn">
          <AlertTriangle size={12} className="shrink-0" />
          <span>{validationError}</span>
        </div>
      )}

      {!isListening && conflict.conflict && conflict.char && (
        <div className="text-[11px] text-amber-400/90 flex items-center gap-1.5 px-1 font-medium bg-amber-500/10 border border-amber-500/25 rounded p-1.5">
          <AlertTriangle size={13} className="shrink-0 text-amber-400" />
          <span>
            {t('hotkey.conflictPolish', {
              char: conflict.char,
              key: conflict.key,
              defaultValue: `Kombinacja koliduje z polskim znakiem '${conflict.char}' (AltGr+${conflict.key})`,
            })}
          </span>
        </div>
      )}
    </div>
  );
};
