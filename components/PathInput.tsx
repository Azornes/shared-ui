import React from 'react';
import { FolderOpen, FileText, X } from 'lucide-react';
import { open } from '@tauri-apps/plugin-dialog';
import { useTranslation } from 'react-i18next';
import { usePathDropTarget } from '../hooks/usePathDropTarget.ts';
import { logger } from '../services/logger.ts';

export interface PathInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  mode?: 'directory' | 'file';
  filters?: { name: string; extensions: string[] }[];
  dialogTitle?: string;
  disabled?: boolean;
  readOnly?: boolean;
  clearable?: boolean;
  className?: string;
  inputClassName?: string;
  buttonLabel?: string;
  extraActions?: React.ReactNode;
  onBrowse?: () => Promise<string | null>;
  /** Optional callback invoked right after a path is dropped via drag-and-drop (in addition to onChange) */
  onPathDrop?: (path: string) => void;
  /** Allow dropping HTTP(S) URLs via HTML5 drag-and-drop (useful for fields accepting URL or path) */
  acceptUrls?: boolean;
  /** Disable drag-and-drop onto this path input */
  disableDrop?: boolean;
}

export const PathInput: React.FC<PathInputProps> = ({
  value,
  onChange,
  placeholder,
  mode = 'directory',
  filters,
  dialogTitle,
  disabled = false,
  readOnly = false,
  clearable = true,
  className = '',
  inputClassName = '',
  buttonLabel,
  extraActions,
  onBrowse,
  onPathDrop,
  acceptUrls = false,
  disableDrop = false,
}) => {
  const { t } = useTranslation();

  const { dropRef, isDragOver, dragProps } = usePathDropTarget({
    disabled: disabled || disableDrop,
    readOnly,
    priority: 10,
    acceptUrls,
    onDropPath: (droppedPath) => {
      onChange(droppedPath);
      onPathDrop?.(droppedPath);
    },
  });

  const handleBrowse = async () => {
    if (disabled) return;
    try {
      const selected = onBrowse
        ? await onBrowse()
        : await open({
            directory: mode === 'directory',
            multiple: false,
            title:
              dialogTitle ||
              (mode === 'directory'
                ? t('common.selectDirectory', { defaultValue: 'Wybierz katalog' })
                : t('common.selectFile', { defaultValue: 'Wybierz plik' })),
            filters: mode === 'file' ? filters : undefined,
            defaultPath: value?.trim() ? value.trim() : undefined,
          });

      if (typeof selected === 'string' && selected.trim()) {
        onChange(selected.trim());
      }
    } catch (err) {
      logger.error('PathInput', 'Błąd podczas otwierania okna wyboru ścieżki', err);
    }
  };

  const browseLabel = buttonLabel || t('common.browse', { defaultValue: 'Przeglądaj...' });

  return (
    <div
      ref={dropRef}
      {...dragProps}
      data-drag-over={isDragOver ? 'true' : undefined}
      className={`flex items-center gap-2 w-full ${className}`.trim()}
    >
      <div className="relative flex-1 min-w-0">
        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          readOnly={readOnly}
          className={`form-input text-xs w-full font-mono bg-[var(--control-bg)] border border-[var(--border)] rounded px-2.5 py-1.5 focus:border-[var(--accent)] text-[var(--fg)] placeholder-[var(--fg-dim)] transition-colors ${
            clearable && value ? 'pr-7' : ''
          } ${inputClassName} ${
            isDragOver ? '!border-[var(--accent)] !ring-2 !ring-[var(--accent)]/35 !bg-[var(--accent)]/10' : ''
          }`.trim()}
        />
        {clearable && value && !disabled && !readOnly && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--fg-dim)] hover:text-[var(--fg)] p-0.5 rounded cursor-pointer transition-colors"
            title={t('common.clear', { defaultValue: 'Wyczyść' })}
          >
            <X size={12} />
          </button>
        )}
      </div>

      {extraActions}

      <button
        type="button"
        onClick={handleBrowse}
        disabled={disabled}
        className="button button-secondary text-xs px-2.5 py-1.5 flex items-center gap-1.5 shrink-0 rounded border border-[var(--border)] bg-[var(--control-bg)] hover:bg-[var(--panel-hover)] text-[var(--fg)] hover:text-[var(--fg-heading)] transition-colors cursor-pointer font-medium disabled:opacity-50 disabled:cursor-not-allowed shadow-2xs"
        title={browseLabel}
      >
        {mode === 'directory' ? (
          <FolderOpen size={13} className="text-[var(--accent)]" />
        ) : (
          <FileText size={13} className="text-[var(--accent)]" />
        )}
        <span className="hidden sm:inline">{browseLabel}</span>
      </button>
    </div>
  );
};
