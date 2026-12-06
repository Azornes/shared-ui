import React, { useState } from 'react';
import { AlertTriangle, Info, ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Modal } from './Modal.tsx';

export type ConfirmModalVariant = 'danger' | 'warning' | 'info';

export interface ConfirmModalProps {
  /** Controls visibility of the confirmation modal */
  isOpen: boolean;
  /** Called when user cancels or closes the modal */
  onClose: () => void;
  /** Called when user confirms the action; async functions automatically disable buttons until resolved */
  onConfirm: () => unknown | Promise<unknown>;
  /** Modal header title */
  title: string;
  /** Optional body text explaining the impact of confirming */
  description?: string;
  /** Optional custom JSX rendered inside the modal body */
  children?: React.ReactNode;
  /** Confirm button label (defaults to i18n common.confirm) */
  confirmLabel?: string;
  /** Cancel button label (defaults to i18n common.cancel) */
  cancelLabel?: string;
  /** Visual tone controlling icon and confirm button styling (default: 'danger') */
  variant?: ConfirmModalVariant;
  /** Optional custom icon for the header */
  icon?: React.ReactNode;
  /** Optional icon placed inside the confirm button */
  confirmIcon?: React.ReactNode;
  /** External loading state in addition to internal async tracking */
  isLoading?: boolean;
  /** Whether to automatically call onClose after onConfirm resolves (default: true) */
  closeOnConfirm?: boolean;
  /** Tailwind max-width class passed to Modal (default: 'max-w-md') */
  maxWidth?: string;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  children,
  confirmLabel,
  cancelLabel,
  variant = 'danger',
  icon,
  confirmIcon,
  isLoading = false,
  closeOnConfirm = true,
  maxWidth = 'max-w-md',
}) => {
  const { t } = useTranslation();
  const [isPending, setIsPending] = useState(false);

  const busy = isLoading || isPending;

  const resolvedIcon =
    icon ??
    (variant === 'danger' ? (
      <AlertTriangle size={18} className="text-red-400" />
    ) : variant === 'warning' ? (
      <ShieldAlert size={18} className="text-amber-400" />
    ) : (
      <Info size={18} className="text-[var(--accent)]" />
    ));

  const confirmBtnClass =
    variant === 'danger'
      ? 'btn-primary !bg-red-600 hover:!bg-red-500 text-xs py-1.5 px-3 flex items-center gap-1.5'
      : variant === 'warning'
        ? 'btn-primary !bg-amber-600 hover:!bg-amber-500 text-xs py-1.5 px-3 flex items-center gap-1.5'
        : 'btn-primary text-xs py-1.5 px-3 flex items-center gap-1.5';

  const handleConfirm = async () => {
    if (busy) return;
    setIsPending(true);
    try {
      await onConfirm();
      if (closeOnConfirm) {
        onClose();
      }
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!busy) onClose();
      }}
      title={title}
      icon={resolvedIcon}
      maxWidth={maxWidth}
      footer={
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="btn-secondary text-xs py-1.5 px-3"
          >
            {cancelLabel ?? t('common.cancel', { defaultValue: 'Anuluj' })}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleConfirm()}
            className={confirmBtnClass}
          >
            {confirmIcon}
            <span>
              {confirmLabel ?? t('common.confirm', { defaultValue: 'Potwierdź' })}
            </span>
          </button>
        </div>
      }
    >
      {description && (
        <p className="text-xs text-[var(--fg-dim)] leading-relaxed">{description}</p>
      )}
      {children}
    </Modal>
  );
};
