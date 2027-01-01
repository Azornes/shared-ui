import React, { useState } from 'react';
import { Check, Copy, Eye, EyeOff, KeyRound, Loader2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useClipboard } from '../hooks/useClipboard.ts';

export interface SecretInputProps {
  /** Current secret / API key value */
  value: string;
  /** Callback fired on value change */
  onChange: (value: string) => void;
  /** Input placeholder text */
  placeholder?: string;
  /** Accessible label for the input field */
  ariaLabel?: string;
  /** Disable input and action buttons */
  disabled?: boolean;
  /** Show a subtle green/neutral badge indicating whether a key is entered (default: false) */
  showStatus?: boolean;
  /** Show a copy-to-clipboard button when value is non-empty (default: true) */
  allowCopy?: boolean;
  /** Show a clear (X) button when value is non-empty (default: true) */
  allowClear?: boolean;
  /** Optional leading icon (defaults to KeyRound) */
  leadingIcon?: React.ReactNode;
  /** Optional connection test callback; renders a Test button when provided */
  onTest?: () => unknown | Promise<unknown>;
  /** Optional custom label for the Test button */
  testLabel?: string;
  /** External testing spinner state */
  isTesting?: boolean;
  /** HTML autocomplete attribute (default: 'off') */
  autoComplete?: string;
  /** Optional extra className for the outer wrapper */
  className?: string;
}

export const SecretInput: React.FC<SecretInputProps> = ({
  value,
  onChange,
  placeholder,
  ariaLabel,
  disabled = false,
  showStatus = false,
  allowCopy = true,
  allowClear = true,
  leadingIcon,
  onTest,
  testLabel,
  isTesting = false,
  autoComplete = 'off',
  className = '',
}) => {
  const { t } = useTranslation();
  const [isVisible, setIsVisible] = useState(false);
  const [internalTesting, setInternalTesting] = useState(false);
  const { hasCopied: copied, copy } = useClipboard();

  const hasValue = Boolean(value && value.trim().length > 0);
  const testing = isTesting || internalTesting;

  const handleTest = async () => {
    if (!onTest || testing || disabled) return;
    setInternalTesting(true);
    try {
      await onTest();
    } finally {
      setInternalTesting(false);
    }
  };

  return (
    <div className={`flex flex-col gap-1.5 w-full ${className}`.trim()}>
      <div className="flex items-center gap-1.5 w-full">
        <div className="relative flex-1 min-w-0 flex items-center">
          <span className="pointer-events-none absolute start-2.5 text-[var(--fg-dim)] flex items-center">
            {leadingIcon ?? <KeyRound size={14} />}
          </span>
          <input
            type={isVisible ? 'text' : 'password'}
            dir="auto"
            value={value}
            disabled={disabled}
            autoComplete={autoComplete}
            spellCheck={false}
            aria-label={
              ariaLabel ??
              t('secretInput.ariaLabel', { defaultValue: 'API key or password' })
            }
            placeholder={
              placeholder ??
              t('secretInput.placeholder', { defaultValue: 'Paste API key...' })
            }
            onChange={(e) => onChange(e.target.value)}
            className="form-input text-xs w-full font-mono bg-[var(--bg)] border border-[var(--border)] rounded-[var(--radius-control)] !ps-8 !pe-20 text-start text-[var(--fg)] placeholder-[var(--fg-dim)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          />

          <div className="absolute end-1.5 flex items-center gap-0.5">
            {allowClear && hasValue && !disabled && (
              <button
                type="button"
                onClick={() => onChange('')}
                aria-label={t('secretInput.clear', { defaultValue: 'Clear value' })}
                title={t('secretInput.clear', { defaultValue: 'Clear value' })}
                className="p-1 rounded text-[var(--fg-dim)] hover:text-[var(--fg)] hover:bg-[var(--control-bg)] transition-colors cursor-pointer"
              >
                <X size={13} />
              </button>
            )}

            {allowCopy && hasValue && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => void copy(value)}
                aria-label={
                  copied
                    ? t('common.copied', { defaultValue: 'Copied!' })
                    : t('common.copy', { defaultValue: 'Copy' })
                }
                title={
                  copied
                    ? t('common.copied', { defaultValue: 'Copied!' })
                    : t('common.copy', { defaultValue: 'Copy' })
                }
                className="p-1 rounded text-[var(--fg-dim)] hover:text-[var(--fg)] hover:bg-[var(--control-bg)] transition-colors cursor-pointer"
              >
                {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
              </button>
            )}

            <button
              type="button"
              disabled={disabled}
              onClick={() => setIsVisible((v) => !v)}
              aria-label={
                isVisible
                  ? t('secretInput.hide', { defaultValue: 'Hide value' })
                  : t('secretInput.show', { defaultValue: 'Show value' })
              }
              title={
                isVisible
                  ? t('secretInput.hide', { defaultValue: 'Hide value' })
                  : t('secretInput.show', { defaultValue: 'Show value' })
              }
              className="p-1 rounded text-[var(--fg-dim)] hover:text-[var(--fg)] hover:bg-[var(--control-bg)] transition-colors cursor-pointer"
            >
              {isVisible ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          </div>
        </div>

        {onTest && (
          <button
            type="button"
            disabled={disabled || testing || !hasValue}
            onClick={() => void handleTest()}
            className="btn-secondary text-xs py-1.5 px-3 shrink-0 flex items-center gap-1.5 whitespace-nowrap"
          >
            {testing && <Loader2 size={13} className="animate-spin" />}
            <span>
              {testing
                ? t('common.testing', { defaultValue: 'Testing...' })
                : (testLabel ?? t('common.test', { defaultValue: 'Test' }))}
            </span>
          </button>
        )}
      </div>

      {showStatus && (
        <div className="flex items-center gap-1.5 text-[11px]">
          <span
            className={`inline-block w-1.5 h-1.5 rounded-full ${
              hasValue ? 'bg-emerald-400' : 'bg-[var(--fg-dim)]/40'
            }`}
          />
          <span className={hasValue ? 'text-emerald-400' : 'text-[var(--fg-dim)]'}>
            {hasValue
              ? t('secretInput.configured', { defaultValue: 'Configured' })
              : t('secretInput.notSet', { defaultValue: 'Not set' })}
          </span>
        </div>
      )}
    </div>
  );
};
