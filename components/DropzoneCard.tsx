import React, { useState, useRef } from 'react';
import { UploadCloud, CheckCircle2, AlertCircle, Loader2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export interface DropzoneStatusMessage {
  type: 'success' | 'error';
  text: string;
}

export interface DropzoneCardProps {
  title?: string;
  subtitle?: string;
  description?: string;
  headerHint?: string;
  headerHintTitle?: string;
  accept?: string;
  multiple?: boolean;
  fileInputRef?: React.RefObject<HTMLInputElement | null>;
  onFilesDrop: (files: File[]) => void | Promise<void>;
  toolbarActions?: React.ReactNode;
  collapsibleContent?: React.ReactNode;
  alertMessage?: string | null;
  statusMessage?: DropzoneStatusMessage | null;
  onDismissStatus?: () => void;
  isProcessing?: boolean;
  processingLabel?: string;
  dragOverlayTitle?: string;
  dragOverlayDesc?: string;
  className?: string;
  children?: React.ReactNode;
}

export const DropzoneCard: React.FC<DropzoneCardProps> = ({
  title,
  subtitle,
  description,
  headerHint,
  headerHintTitle,
  accept,
  multiple = true,
  fileInputRef: externalFileInputRef,
  onFilesDrop,
  toolbarActions,
  collapsibleContent,
  alertMessage,
  statusMessage,
  onDismissStatus,
  isProcessing = false,
  processingLabel,
  dragOverlayTitle,
  dragOverlayDesc,
  className = '',
  children,
}) => {
  const { t } = useTranslation();
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const internalFileInputRef = useRef<HTMLInputElement>(null);
  const activeFileInputRef = externalFileInputRef ?? internalFileInputRef;
  const dragCounter = useRef(0);

  const effectiveProcessingLabel =
    processingLabel ?? t('dropzone.processing', { defaultValue: 'Przetwarzanie...' });
  const effectiveDragTitle =
    dragOverlayTitle ?? t('dropzone.dropActiveTitle', { defaultValue: 'Upuść pliki tutaj' });
  const effectiveDragDesc =
    dragOverlayDesc ?? t('dropzone.dropActiveDesc', { defaultValue: 'Zwolnij przycisk myszy, aby przetworzyć pliki' });

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current += 1;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDraggingOver(true);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current -= 1;
    if (dragCounter.current <= 0) {
      dragCounter.current = 0;
      setIsDraggingOver(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current = 0;
    setIsDraggingOver(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await onFilesDrop(Array.from(e.dataTransfer.files));
    }
  };

  const handleSelectFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      e.target.value = '';
      await onFilesDrop(files);
    }
  };

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative rounded-2xl border transition-all duration-200 p-4 sm:p-5 overflow-hidden ${
        isDraggingOver
          ? 'border-[var(--accent)] bg-[var(--accent)]/15 shadow-lg ring-2 ring-[var(--accent)]/30'
          : 'border-[var(--border)] bg-[var(--card-bg)] hover:border-[var(--border-strong)]'
      } ${className}`.trim()}
    >
      {(title || description || headerHint || toolbarActions) && (
        <div className="flex flex-col lg:flex-row items-start justify-between gap-4">
          {(title || subtitle || description || headerHint) && (
            <div className="min-w-0">
              {(title || headerHint) && (
                <div className="flex items-center gap-2.5 flex-wrap">
                  {title && (
                    <h2 className="text-2xl font-bold text-[var(--fg-heading)] tracking-tight leading-7">
                      {title}
                    </h2>
                  )}
                  {headerHint && (
                    <button
                      type="button"
                      onClick={() => activeFileInputRef.current?.click()}
                      className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] font-medium bg-[var(--control-bg)] hover:bg-[var(--panel-hover)] border border-[var(--border)] text-[var(--fg-dim)] hover:text-[var(--fg)] transition-all cursor-pointer select-none"
                      title={headerHintTitle || headerHint}
                    >
                      <UploadCloud size={12} className="text-[var(--accent)]" />
                      <span>{headerHint}</span>
                    </button>
                  )}
                </div>
              )}
              {subtitle && (
                <p className="text-xs font-medium text-[var(--fg)] mt-1">{subtitle}</p>
              )}
              {description && (
                <p className="text-xs text-[var(--fg-dim)] mt-1.5 max-w-xl leading-relaxed">
                  {description}
                </p>
              )}
            </div>
          )}

          {toolbarActions && (
            <div className="flex items-center gap-1.5 flex-wrap lg:justify-end">
              {toolbarActions}
            </div>
          )}
        </div>
      )}

      {children}

      {collapsibleContent}

      {alertMessage && (
        <div className="text-xs p-2.5 mt-3.5 rounded-xl bg-[var(--accent)]/10 border border-[var(--accent)]/30 text-[var(--fg-heading)] flex items-center justify-between animate-fadeIn">
          <span>{alertMessage}</span>
        </div>
      )}

      {statusMessage && (
        <div
          className={`flex items-start justify-between gap-2.5 p-2.5 mt-3.5 rounded-xl text-xs border animate-fadeIn ${
            statusMessage.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {statusMessage.type === 'success' ? (
              <CheckCircle2 size={15} className="shrink-0 text-emerald-400" />
            ) : (
              <AlertCircle size={15} className="shrink-0 text-rose-400" />
            )}
            <span className="leading-relaxed break-all">{statusMessage.text}</span>
          </div>
          {onDismissStatus && (
            <button
              type="button"
              onClick={onDismissStatus}
              className="text-[var(--fg-dim)] hover:text-[var(--fg)] p-0.5 cursor-pointer shrink-0 ml-2"
              aria-label={t('common.close', { defaultValue: 'Zamknij' })}
            >
              <X size={13} />
            </button>
          )}
        </div>
      )}

      {isDraggingOver && (
        <div className="absolute inset-0 z-30 pointer-events-none rounded-2xl bg-[var(--panel)]/95 backdrop-blur-xs border-2 border-dashed border-[var(--accent)] flex items-center justify-center gap-3.5 p-4 animate-fadeIn shadow-2xl">
          <div className="w-10 h-10 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-center shrink-0 shadow-md">
            <UploadCloud size={20} className="animate-bounce" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[var(--fg-heading)]">{effectiveDragTitle}</p>
            <p className="text-[11px] text-[var(--fg-dim)] mt-0.5">{effectiveDragDesc}</p>
          </div>
        </div>
      )}

      {isProcessing && (
        <div className="absolute inset-0 z-30 pointer-events-none rounded-2xl bg-[var(--panel)]/80 backdrop-blur-xs flex items-center justify-center gap-2.5 p-4 animate-fadeIn">
          <Loader2 size={20} className="animate-spin text-[var(--accent)]" />
          <span className="text-xs font-medium text-[var(--fg-heading)]">
            {effectiveProcessingLabel}
          </span>
        </div>
      )}

      <input
        ref={activeFileInputRef}
        type="file"
        multiple={multiple}
        accept={accept}
        onChange={handleSelectFiles}
        className="hidden"
      />
    </div>
  );
};
