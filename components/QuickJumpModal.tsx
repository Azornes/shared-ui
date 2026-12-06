import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Delete, Search, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export interface QuickJumpItem {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  icon?: React.ReactNode;
  keywords?: string[];
}

export interface QuickJumpModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: QuickJumpItem[];
  onSelect: (item: QuickJumpItem) => void;
  /** Optional controlled search query when using custom domain-level ranking/filtering */
  query?: string;
  onQueryChange?: (query: string) => void;
  ariaLabel?: string;
  placeholder?: string;
  emptyText?: string;
  hintText?: string;
  shortcutLabel?: string;
  clearLabel?: string;
  closeLabel?: string;
  maxResults?: number;
  maxHeightClassName?: string;
  modalTestId?: string;
  inputTestId?: string;
  itemTestIdPrefix?: string;
}

function normalizeSearchValue(text: string): string {
  return text
    .replace(/ł/g, 'l')
    .replace(/Ł/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const QuickJumpDialogContent: React.FC<Omit<QuickJumpModalProps, 'isOpen'>> = ({
  onClose,
  items,
  onSelect,
  query: controlledQuery,
  onQueryChange,
  ariaLabel,
  placeholder,
  emptyText,
  hintText,
  shortcutLabel = 'Ctrl/⌘ + K',
  clearLabel,
  closeLabel,
  maxResults = 24,
  maxHeightClassName = 'max-h-[55vh]',
  modalTestId,
  inputTestId,
  itemTestIdPrefix,
}) => {
  const { t } = useTranslation();
  const [internalQuery, setInternalQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const isControlled = controlledQuery !== undefined && onQueryChange !== undefined;
  const activeQuery = isControlled ? controlledQuery : internalQuery;

  const [selectionState, setSelectionState] = useState<{ query: string; index: number }>({
    query: activeQuery,
    index: 0,
  });

  const setQueryValue = (next: string) => {
    setSelectionState({ query: next, index: 0 });
    if (isControlled) {
      onQueryChange(next);
    } else {
      setInternalQuery(next);
    }
  };

  const visibleItems = useMemo(() => {
    if (isControlled) {
      return items.slice(0, maxResults);
    }
    const q = normalizeSearchValue(activeQuery);
    const filtered = !q
      ? items
      : items.filter((item) => {
          const haystack = normalizeSearchValue(
            [item.title, item.subtitle ?? '', item.badge ?? '', ...(item.keywords ?? [])].join(' ')
          );
          return haystack.includes(q);
        });
    return filtered.slice(0, maxResults);
  }, [activeQuery, isControlled, items, maxResults]);

  const activeIndex =
    selectionState.query === activeQuery &&
    selectionState.index >= 0 &&
    selectionState.index < visibleItems.length
      ? selectionState.index
      : 0;

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const effectiveAriaLabel =
    ariaLabel || t('quickJump.ariaLabel', { defaultValue: 'Szybki skok i paleta poleceń' });
  const effectivePlaceholder =
    placeholder || t('quickJump.placeholder', { defaultValue: 'Szukaj poleceń, widoków, pozycji...' });
  const effectiveEmpty =
    emptyText || t('quickJump.empty', { defaultValue: 'Brak pasujących wyników.' });
  const effectiveHint =
    hintText || t('quickJump.hint', { defaultValue: '↑↓ Nawigacja · Enter Otwórz · Esc Zamknij' });
  const effectiveClear =
    clearLabel || t('quickJump.clear', { defaultValue: 'Wyczyść wyszukiwanie' });
  const effectiveClose =
    closeLabel || t('quickJump.close', { defaultValue: 'Zamknij' });

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectionState({
        query: activeQuery,
        index: visibleItems.length > 0 ? (activeIndex + 1) % visibleItems.length : 0,
      });
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectionState({
        query: activeQuery,
        index:
          visibleItems.length > 0
            ? (activeIndex - 1 + visibleItems.length) % visibleItems.length
            : 0,
      });
      return;
    }
    if (e.key === 'Enter' && visibleItems[activeIndex]) {
      e.preventDefault();
      onSelect(visibleItems[activeIndex]);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[900] flex items-start justify-center pt-[10vh] px-4 bg-black/55 backdrop-blur-xs"
      data-testid={modalTestId}
      role="dialog"
      aria-modal="true"
      aria-label={effectiveAriaLabel}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={handleKeyDown}
    >
      <div className="w-full max-w-xl bg-[var(--panel)] border border-[var(--border-strong)] rounded-xl shadow-2xl overflow-hidden flex flex-col">
        <div className="flex items-center gap-2.5 px-3.5 py-3 border-b border-[var(--border)] bg-[var(--topbar-bg)]">
          <Search size={16} className="text-[var(--accent)] shrink-0" />
          <input
            ref={inputRef}
            data-testid={inputTestId}
            type="text"
            value={activeQuery}
            onChange={(e) => setQueryValue(e.target.value)}
            placeholder={effectivePlaceholder}
            aria-label={effectivePlaceholder}
            className="flex-1 bg-transparent border-none outline-none text-sm text-[var(--fg-heading)] placeholder:text-[var(--fg-dim)]"
          />
          {activeQuery && (
            <>
              <button
                type="button"
                onClick={() => setQueryValue('')}
                className="p-1 rounded text-[var(--fg-dim)] hover:text-[var(--fg-heading)] cursor-pointer"
                aria-label={effectiveClear}
                title={effectiveClear}
              >
                <Delete size={14} />
              </button>
              <span className="h-4 w-px bg-[var(--border)] shrink-0" aria-hidden="true" />
            </>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-[var(--fg-dim)] hover:text-[var(--fg-heading)] cursor-pointer"
            aria-label={effectiveClose}
            title={effectiveClose}
          >
            <X size={15} />
          </button>
        </div>

        <div className={`${maxHeightClassName} overflow-y-auto divide-y divide-[var(--border)]`}>
          {visibleItems.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-[var(--fg-dim)]">
              {effectiveEmpty}
            </div>
          ) : (
            visibleItems.map((item, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={itemTestIdPrefix ? `${itemTestIdPrefix}-${item.id}` : undefined}
                  onMouseEnter={() => setSelectionState({ query: activeQuery, index: idx })}
                  onClick={() => {
                    onSelect(item);
                    onClose();
                  }}
                  className={`w-full text-start px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    active ? 'bg-[var(--active-bg)]' : 'hover:bg-[var(--panel-hover)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {item.icon && (
                      <span className="w-7 h-7 rounded-md bg-[var(--control-bg)] border border-[var(--border)] flex items-center justify-center text-[var(--accent)] shrink-0">
                        {item.icon}
                      </span>
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--fg-heading)] truncate">
                        {item.title}
                      </div>
                      {item.subtitle && (
                        <div className="text-[11px] text-[var(--fg-dim)] truncate">
                          {item.subtitle}
                        </div>
                      )}
                    </div>
                  </div>
                  {item.badge && (
                    <span className="settings-badge shrink-0 inline-flex items-center gap-1">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        <div className="px-3.5 py-2 border-t border-[var(--border)] bg-[var(--topbar-bg)] text-[11px] text-[var(--fg-dim)] flex items-center justify-between">
          <span>{effectiveHint}</span>
          {shortcutLabel && (
            <span className="font-mono text-[10px] opacity-75">{shortcutLabel}</span>
          )}
        </div>
      </div>
    </div>
  );
};

export const QuickJumpModal: React.FC<QuickJumpModalProps> = ({ isOpen, ...props }) => {
  if (!isOpen) return null;
  return <QuickJumpDialogContent {...props} />;
};
