import { useState, useRef, useEffect, useMemo } from 'react';
import { Search, X, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  rankQuickSearchItems,
  type QuickSearchItem,
} from '../utils/quickSearch.ts';
import {
  createPointerClickGuard,
  isPrimaryPointerActivation,
} from '../utils/pointerActivation.ts';

export interface SettingsQuickSearchProps<TTarget extends string = string> {
  /** Localized searchable settings items */
  items: readonly QuickSearchItem<TTarget>[];
  /** Invoked when the user picks a matching entry */
  onSelect: (targetId: TTarget, item: QuickSearchItem<TTarget>) => void;
  /** Bind global Ctrl+K / Cmd+K to focus the search input (default: true) */
  enableShortcut?: boolean;
  /** Shortcut badge rendered on the right side when query is empty (default: 'Ctrl+K') */
  shortcutLabel?: string;
  /** Custom input placeholder (defaults to `sharedQuickSearch.placeholder`) */
  placeholder?: string;
  /** Custom input aria-label (defaults to `sharedQuickSearch.ariaLabel`) */
  ariaLabel?: string;
  /** Custom empty state message (defaults to `sharedQuickSearch.noResults`) */
  noResultsLabel?: string;
  /** Maximum results displayed in the dropdown (default: 8) */
  maxResults?: number;
  /** Optional className for the outer container */
  className?: string;
  /** Optional data-testid for the input (default: 'settings-quick-search-input') */
  inputTestId?: string;
  /** Optional data-testid for the results popover (default: 'settings-quick-search-results') */
  resultsTestId?: string;
  /** Optional prefix for per-result data-testid (default: 'settings-search-result-') */
  resultTestIdPrefix?: string;
  /** Activate result buttons immediately on primary mouse/pen pointerdown (default: true) */
  activateOnPointerDown?: boolean;
}

export function SettingsQuickSearch<TTarget extends string = string>({
  items,
  onSelect,
  enableShortcut = true,
  shortcutLabel = 'Ctrl+K',
  placeholder,
  ariaLabel,
  noResultsLabel,
  maxResults = 8,
  className = 'relative px-3 pt-2.5 pb-1',
  inputTestId = 'settings-quick-search-input',
  resultsTestId = 'settings-quick-search-results',
  resultTestIdPrefix = 'settings-search-result-',
  activateOnPointerDown = true,
}: SettingsQuickSearchProps<TTarget>) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const resultPointerGuardRef = useRef(createPointerClickGuard());

  const matches = useMemo(() => rankQuickSearchItems(query, items), [query, items]);
  const visibleMatches = useMemo(() => matches.slice(0, maxResults), [matches, maxResults]);
  const safeActiveIndex =
    visibleMatches.length > 0 ? Math.min(activeIndex, visibleMatches.length - 1) : 0;

  useEffect(() => {
    if (!enableShortcut) return;
    const handleGlobalKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        const input = inputRef.current;
        if (!input || input.offsetParent === null) return;
        e.preventDefault();
        input.focus();
        setIsOpen(true);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [enableShortcut]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const handleSelectItem = (item: QuickSearchItem<TTarget>) => {
    onSelect(item.targetId, item);
    setQuery('');
    setActiveIndex(0);
    setIsOpen(false);
    inputRef.current?.blur();
  };

  const effectivePlaceholder =
    placeholder ?? t('sharedQuickSearch.placeholder', { defaultValue: 'Search settings...' });
  const effectiveAriaLabel =
    ariaLabel ?? t('sharedQuickSearch.ariaLabel', { defaultValue: 'Search settings' });
  const effectiveNoResults =
    noResultsLabel ??
    t('sharedQuickSearch.noResults', { defaultValue: 'No matching settings found.' });

  return (
    <div ref={containerRef} className={className}>
      <div className="relative flex items-center">
        <Search
          size={13}
          className="absolute start-2.5 text-[var(--fg-dim)] pointer-events-none"
        />
        <input
          ref={inputRef}
          type="text"
          data-testid={inputTestId}
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
            setIsOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setIsOpen(false);
              setQuery('');
              setActiveIndex(0);
              inputRef.current?.blur();
            } else if (e.key === 'ArrowDown' && visibleMatches.length > 0) {
              e.preventDefault();
              setActiveIndex((prev) => (prev + 1) % visibleMatches.length);
            } else if (e.key === 'ArrowUp' && visibleMatches.length > 0) {
              e.preventDefault();
              setActiveIndex((prev) => (prev - 1 + visibleMatches.length) % visibleMatches.length);
            } else if (e.key === 'Enter' && visibleMatches[safeActiveIndex]) {
              e.preventDefault();
              handleSelectItem(visibleMatches[safeActiveIndex].item);
            }
          }}
          placeholder={effectivePlaceholder}
          aria-label={effectiveAriaLabel}
          className="w-full ps-8 pe-16 py-1.5 text-xs rounded-lg bg-[var(--control-bg)] border border-[var(--border)] focus:border-[var(--accent)] outline-none text-[var(--fg)] placeholder:text-[var(--fg-dim)]"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setActiveIndex(0);
              inputRef.current?.focus();
            }}
            aria-label={t('common.clear', { defaultValue: 'Clear' })}
            className="absolute end-2 p-0.5 rounded text-[var(--fg-dim)] hover:text-[var(--fg)] cursor-pointer"
          >
            <X size={12} />
          </button>
        ) : shortcutLabel ? (
          <span className="absolute end-2 flex items-center pointer-events-none">
            <kbd
              dir="ltr"
              className="px-1.5 py-0.5 text-[9.5px] font-mono rounded bg-[var(--panel)] border border-[var(--border)] text-[var(--fg-dim)]"
            >
              {shortcutLabel}
            </kbd>
          </span>
        ) : null}
      </div>

      {isOpen && query.trim().length > 0 && (
        <div
          role="listbox"
          data-testid={resultsTestId}
          className="absolute start-3 end-3 top-full mt-1 z-50 rounded-lg border border-[var(--border-strong)] bg-[var(--panel)] shadow-xl max-h-72 overflow-y-auto py-1"
        >
          {visibleMatches.length === 0 ? (
            <div className="px-3 py-2.5 text-xs text-[var(--fg-dim)]">
              {effectiveNoResults}
            </div>
          ) : (
            visibleMatches.map((match, idx) => (
              <button
                key={match.item.id}
                type="button"
                role="option"
                aria-selected={idx === safeActiveIndex}
                data-testid={`${resultTestIdPrefix}${match.item.id}`}
                onPointerDown={(e) => {
                  if (!activateOnPointerDown || !isPrimaryPointerActivation(e)) {
                    return;
                  }
                  e.preventDefault();
                  resultPointerGuardRef.current.markActivated(match.item.id);
                  handleSelectItem(match.item);
                }}
                onClick={(e) => {
                  if (
                    activateOnPointerDown &&
                    resultPointerGuardRef.current.shouldIgnoreClick(match.item.id, e.detail)
                  ) {
                    return;
                  }
                  handleSelectItem(match.item);
                }}
                onMouseEnter={() => setActiveIndex(idx)}
                className={`w-full text-start px-3 py-2 flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                  idx === safeActiveIndex
                    ? 'bg-[var(--accent)]/15 text-[var(--fg-heading)]'
                    : 'text-[var(--fg)] hover:bg-[var(--panel-hover)]'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-medium truncate">{match.item.title}</div>
                  {match.item.description && (
                    <div className="text-[10.5px] text-[var(--fg-dim)] truncate">
                      {match.item.description}
                    </div>
                  )}
                </div>
                <ArrowRight size={12} className="shrink-0 text-[var(--accent)] rtl:rotate-180" />
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
