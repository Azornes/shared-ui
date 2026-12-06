import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Copy, Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { writeTextToClipboard, resolveCopyTitle, resolveCopyLabel } from '../utils/clipboard.ts';

export interface CopyButtonProps {
  /** Text to copy, or an accessor function returning text */
  text: string | (() => string | Promise<string>);
  /** Icon size in pixels (default: 13) */
  size?: number;
  /** Custom class for the button container */
  className?: string;
  /** Custom class for the normal copy icon */
  iconClassName?: string;
  /** Custom class for the check icon */
  copiedIconClassName?: string;
  /** Tooltip or title when not copied */
  title?: string;
  /** Tooltip or title when copied */
  copiedTitle?: string;
  /** Optional text label next to the icon */
  label?: string;
  /** Optional text label when copied */
  copiedLabel?: string;
  /** Duration in ms to display copied state (default: 2000) */
  timeout?: number;
  /** Disables the button */
  disabled?: boolean;
  /** Optional callback fired after successful clipboard write */
  onCopied?: (text: string) => void;
  /** Accessible ARIA label */
  ariaLabel?: string;
  /** Custom child rendering: function receiving copied boolean, or static children */
  children?: React.ReactNode | ((copied: boolean) => React.ReactNode);
}

export const CopyButton: React.FC<CopyButtonProps> = ({
  text,
  size = 13,
  className = 'p-1 rounded text-[var(--fg-dim)] hover:text-[var(--fg)] hover:bg-[var(--panel-hover)] transition-all cursor-pointer',
  iconClassName = '',
  copiedIconClassName = 'text-emerald-400',
  title,
  copiedTitle,
  label,
  copiedLabel,
  timeout = 2000,
  disabled = false,
  onCopied,
  ariaLabel,
  children,
}) => {
  const { t } = useTranslation();
  const [isCopied, setIsCopied] = useState(false);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const handleClick = useCallback(
    async (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      if (disabled) return;

      const raw = typeof text === 'function' ? await text() : text;
      if (!raw) return;

      const ok = await writeTextToClipboard(raw);
      if (ok) {
        setIsCopied(true);
        if (timeoutRef.current !== null) {
          window.clearTimeout(timeoutRef.current);
        }
        timeoutRef.current = window.setTimeout(() => {
          setIsCopied(false);
          timeoutRef.current = null;
        }, timeout);
        onCopied?.(raw);
      }
    },
    [text, disabled, timeout, onCopied]
  );

  const effectiveTitle = title ?? t('common.copy', { defaultValue: 'Kopiuj' });
  const effectiveCopiedTitle = copiedTitle ?? t('common.copied', { defaultValue: 'Skopiowano!' });
  const currentTitle = resolveCopyTitle(isCopied, effectiveTitle, effectiveCopiedTitle);
  const currentLabel = resolveCopyLabel(isCopied, label, copiedLabel);

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled}
      className={className}
      title={currentTitle}
      aria-label={ariaLabel || currentTitle}
    >
      {typeof children === 'function' ? (
        children(isCopied)
      ) : children ? (
        <>
          {isCopied ? (
            <Check size={size} className={copiedIconClassName} />
          ) : (
            <Copy size={size} className={iconClassName} />
          )}
          {children}
        </>
      ) : (
        <>
          {isCopied ? (
            <Check size={size} className={copiedIconClassName} />
          ) : (
            <Copy size={size} className={iconClassName} />
          )}
          {currentLabel && <span>{currentLabel}</span>}
        </>
      )}
    </button>
  );
};
