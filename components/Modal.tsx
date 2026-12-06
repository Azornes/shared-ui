import React, { useEffect, useCallback, useId } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export interface ModalProps {
  isOpen?: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  headerActions?: React.ReactNode;
  maxWidth?: string | number;
  height?: string | number;
  maxHeight?: string | number;
  className?: string;
  cardClassName?: string;
  bodyClassName?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  closeOnEscape?: boolean;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen = true,
  onClose,
  title,
  subtitle,
  icon,
  headerActions,
  maxWidth,
  height,
  maxHeight,
  className = '',
  cardClassName = '',
  bodyClassName = '',
  children,
  footer,
  closeOnEscape = true,
}) => {
  const { t } = useTranslation();
  const titleId = useId();

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (closeOnEscape && e.key === 'Escape') {
        onClose();
      }
    },
    [closeOnEscape, onClose]
  );

  useEffect(() => {
    if (!isOpen) return;
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  const cardStyle: React.CSSProperties = {
    ...(maxWidth ? { maxWidth } : {}),
    ...(height ? { height } : {}),
    ...(maxHeight ? { maxHeight } : {}),
  };

  return (
    <div className={`modal-overlay ${className}`.trim()}>
      <div
        className={`modal-card ${cardClassName}`.trim()}
        style={cardStyle}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="modal-header">
          {subtitle ? (
            <div>
              <h3 id={titleId}>
                {icon}
                {title}
              </h3>
              <p className="text-xs text-[var(--fg-dim)] mt-0.5">{subtitle}</p>
            </div>
          ) : (
            <h3 id={titleId}>
              {icon}
              {title}
            </h3>
          )}
          <div className="flex items-center gap-2">
            {headerActions}
            <button
              type="button"
              onClick={onClose}
              className="icon-btn"
              style={{ width: '28px', height: '28px' }}
              title={t('modal.close', { defaultValue: 'Zamknij' })}
              aria-label={t('modal.close', { defaultValue: 'Zamknij' })}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        <div className={`modal-body ${bodyClassName}`.trim()}>{children}</div>

        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
};
