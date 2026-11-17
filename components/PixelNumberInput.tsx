import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { parseAndClampPixelValue } from '../utils/pixelInput.ts';

export interface PixelNumberInputProps {
  value: number;
  min: number;
  max: number;
  defaultValue: number;
  onChange: (val: number) => void;
  onPreviewChange?: (val: number | null) => void;
  className?: string;
  unit?: string;
  ariaLabel?: string;
}

export const PixelNumberInput: React.FC<PixelNumberInputProps> = ({
  value,
  min,
  max,
  defaultValue,
  onChange,
  onPreviewChange,
  className = '',
  unit = 'pix',
  ariaLabel,
}) => {
  const { t } = useTranslation();
  const [localVal, setLocalVal] = useState<string>(String(value));
  const [isDragging, setIsDragging] = useState(false);
  const dragCleanupRef = useRef<(() => void) | null>(null);
  const latestValRef = useRef<number>(value);

  useEffect(() => {
    if (!isDragging) {
      setLocalVal(String(value));
      latestValRef.current = value;
    }
  }, [value, isDragging]);

  useEffect(() => {
    return () => {
      dragCleanupRef.current?.();
    };
  }, []);

  const commit = (raw: string) => {
    const clamped = parseAndClampPixelValue(raw, min, max, defaultValue);
    setLocalVal(String(clamped));
    latestValRef.current = clamped;
    onPreviewChange?.(null);
    onChange(clamped);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw !== '' && !/^\d+$/.test(raw)) return;

    setLocalVal(raw);

    const parsed = parseInt(raw, 10);
    if (!isNaN(parsed) && parsed >= min && parsed <= max) {
      latestValRef.current = parsed;
      onChange(parsed);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      commit(localVal);
      (e.target as HTMLInputElement).blur();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const current = parseAndClampPixelValue(localVal, min, max, defaultValue);
      const next = Math.min(max, current + 1);
      setLocalVal(String(next));
      latestValRef.current = next;
      onChange(next);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const current = parseAndClampPixelValue(localVal, min, max, defaultValue);
      const next = Math.max(min, current - 1);
      setLocalVal(String(next));
      latestValRef.current = next;
      onChange(next);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLInputElement>) => {
    if (document.activeElement !== e.currentTarget) return;
    e.preventDefault();
    const current = parseAndClampPixelValue(localVal, min, max, defaultValue);
    const next = e.deltaY < 0 ? Math.min(max, current + 1) : Math.max(min, current - 1);
    setLocalVal(String(next));
    latestValRef.current = next;
    onChange(next);
  };

  const handlePointerDown = (direction: 'up' | 'down', e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();

    const targetEl = e.currentTarget as HTMLElement;
    try {
      targetEl.setPointerCapture(e.pointerId);
    } catch {
      // Ignore in environments where setPointerCapture is unsupported
    }

    const startY = e.clientY;
    const initialVal = parseAndClampPixelValue(localVal, min, max, defaultValue);
    let latestVal = initialVal;
    latestValRef.current = initialVal;
    let hasMoved = false;
    let didAutoRepeat = false;

    setIsDragging(true);
    document.body.style.cursor = 'ns-resize';
    document.body.style.userSelect = 'none';

    let repeatInterval: number | null = null;
    const holdTimer = window.setTimeout(() => {
      repeatInterval = window.setInterval(() => {
        if (hasMoved) return;
        didAutoRepeat = true;
        const current = latestVal;
        const next = direction === 'up' ? Math.min(max, current + 1) : Math.max(min, current - 1);
        if (next !== latestVal) {
          latestVal = next;
          latestValRef.current = next;
          setLocalVal(String(next));
          onPreviewChange?.(next);
        }
      }, 75);
    }, 280);

    const onPointerMove = (moveEv: PointerEvent) => {
      const deltaY = startY - moveEv.clientY;
      if (Math.abs(deltaY) >= 4) {
        hasMoved = true;
        clearTimeout(holdTimer);
        if (repeatInterval !== null) {
          clearInterval(repeatInterval);
          repeatInterval = null;
        }

        const steps = Math.round(deltaY / 6);
        const next = Math.max(min, Math.min(max, initialVal + steps));
        if (next !== latestVal) {
          latestVal = next;
          latestValRef.current = next;
          setLocalVal(String(next));
          onPreviewChange?.(next);
        }
      }
    };

    const cleanup = () => {
      clearTimeout(holdTimer);
      if (repeatInterval !== null) {
        clearInterval(repeatInterval);
      }
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', cleanup);
      try {
        if (targetEl.hasPointerCapture(e.pointerId)) {
          targetEl.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      setIsDragging(false);
      dragCleanupRef.current = null;
    };

    const onPointerUp = () => {
      cleanup();

      if (!hasMoved && !didAutoRepeat) {
        const singleStep = direction === 'up' ? Math.min(max, initialVal + 1) : Math.max(min, initialVal - 1);
        setLocalVal(String(singleStep));
        latestValRef.current = singleStep;
        onPreviewChange?.(null);
        onChange(singleStep);
      } else {
        setLocalVal(String(latestVal));
        latestValRef.current = latestVal;
        onPreviewChange?.(null);
        onChange(latestVal);
      }
    };

    dragCleanupRef.current = cleanup;
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', cleanup);
  };

  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <div
        className={`chatgpt-pix-input group relative flex items-center ${
          isDragging ? 'ring-1 ring-[var(--accent)] border-[var(--accent)]' : ''
        }`}
      >
        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          aria-label={ariaLabel}
          value={localVal}
          onFocus={(e) => e.target.select()}
          onChange={handleInputChange}
          onBlur={() => commit(localVal)}
          onKeyDown={handleKeyDown}
          onWheel={handleWheel}
          className="w-6 bg-transparent text-right font-mono text-xs text-[var(--fg)] outline-none cursor-text px-0.5"
        />
        <div
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) {
              handlePointerDown('up', e);
            }
          }}
          className={`flex flex-col select-none pl-0.5 transition-opacity ${
            isDragging ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'
          }`}
        >
          <button
            type="button"
            tabIndex={-1}
            onPointerDown={(e) => handlePointerDown('up', e)}
            className="h-2.5 w-3.5 flex items-center justify-center text-[var(--fg-dim)] hover:text-[var(--fg-heading)] active:text-[var(--accent)] hover:bg-[var(--panel-hover)] rounded-xs cursor-ns-resize transition-colors"
            title={t('themePicker.increaseTitle', { defaultValue: 'Zwiększ o 1 (lub przytrzymaj i przeciągnij w górę/dół)' })}
          >
            <svg width="7" height="4" viewBox="0 0 7 4" fill="currentColor">
              <path d="M3.5 0L7 4H0L3.5 0Z" />
            </svg>
          </button>
          <button
            type="button"
            tabIndex={-1}
            onPointerDown={(e) => handlePointerDown('down', e)}
            className="h-2.5 w-3.5 flex items-center justify-center text-[var(--fg-dim)] hover:text-[var(--fg-heading)] active:text-[var(--accent)] hover:bg-[var(--panel-hover)] rounded-xs cursor-ns-resize transition-colors mt-0.5"
            title={t('themePicker.decreaseTitle', { defaultValue: 'Zmniejsz o 1 (lub przytrzymaj i przeciągnij w górę/dół)' })}
          >
            <svg width="7" height="4" viewBox="0 0 7 4" fill="currentColor">
              <path d="M3.5 4L0 0H7L3.5 4Z" />
            </svg>
          </button>
        </div>
      </div>
      {unit && <span className="text-xs text-[var(--fg-dim)] select-none">{unit}</span>}
    </div>
  );
};
