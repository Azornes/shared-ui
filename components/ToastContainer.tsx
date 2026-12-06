import React from 'react';
import { AlertCircle, Sparkles, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ToastMessage } from '../types/index.ts';
import { CopyButton } from './CopyButton.tsx';

export interface ToastContainerProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
  extraActions?: React.ReactNode | ((toast: ToastMessage) => React.ReactNode);
  copyErrorLabel?: string;
  copiedLabel?: string;
  copyErrorTitle?: string;
  closeTitle?: string;
  className?: string;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({
  toast,
  onDismiss,
  extraActions,
  copyErrorLabel,
  copiedLabel,
  copyErrorTitle,
  closeTitle,
  className = '',
}) => {
  const { t } = useTranslation();

  if (!toast) return null;

  const effectiveCopyLabel = copyErrorLabel ?? t('toast.copyError', { defaultValue: 'Kopiuj błąd' });
  const effectiveCopiedLabel = copiedLabel ?? t('toast.copied', { defaultValue: 'Skopiowano!' });
  const effectiveCopyTitle =
    copyErrorTitle ?? t('toast.copyErrorTitle', { defaultValue: 'Kopiuj treść błędu do schowka' });
  const effectiveCloseTitle =
    closeTitle ?? t('toast.closeToast', { defaultValue: 'Zamknij powiadomienie' });

  const resolvedExtra = typeof extraActions === 'function' ? extraActions(toast) : extraActions;

  return (
    <div className={`floating-toast ${toast.type} ${className}`.trim()}>
      {toast.type === 'error' ? (
        <AlertCircle size={16} className="text-red-400 shrink-0" />
      ) : (
        <Sparkles size={15} className="shrink-0" />
      )}
      <span className="select-text break-all flex-1">{toast.message}</span>
      {(toast.type === 'error' || resolvedExtra) && (
        <div className="flex items-center gap-1.5 ml-2 shrink-0">
          {toast.type === 'error' && (
            <CopyButton
              text={toast.message}
              size={11}
              label={effectiveCopyLabel}
              copiedLabel={effectiveCopiedLabel}
              title={effectiveCopyTitle}
              className="px-2 py-0.5 rounded text-[11px] font-medium bg-red-950/60 hover:bg-red-900/80 border border-red-500/40 text-red-200 flex items-center gap-1 transition-colors cursor-pointer"
            />
          )}
          {resolvedExtra}
        </div>
      )}
      <button
        type="button"
        onClick={onDismiss}
        className="p-0.5 rounded text-[var(--fg-dim)] hover:text-[var(--fg)] transition-colors ml-1 cursor-pointer"
        title={effectiveCloseTitle}
        aria-label={effectiveCloseTitle}
      >
        <X size={14} />
      </button>
    </div>
  );
};
