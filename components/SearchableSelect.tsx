import React, { useState, useRef, useEffect, useLayoutEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Search, X, ChevronDown, Check, Info, Layers } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { HelpTip } from './HelpTip.tsx';

export type SearchableSelectBadgeType =
  | 'dll'
  | 'free'
  | 'api'
  | 'offline'
  | 'dynamic'
  | 'ai'
  | 'neural'
  | 'default'
  | (string & {});

export interface SearchableSelectBadge {
  text: string;
  type?: SearchableSelectBadgeType;
  title?: string;
}

export interface SearchableSelectOption<TInfo = unknown> {
  value: string;
  label: string;
  description?: string;
  badge?: string;
  badgeType?: SearchableSelectBadgeType;
  badges?: SearchableSelectBadge[];
  icon?: React.ReactNode;
  iconId?: string;
  keywords?: string[];
  disabled?: boolean;
  infoId?: string;
  infoData?: TInfo;
  readiness?: {
    status: 'ready' | 'needs_config' | 'needs_model' | 'disabled';
    dotColor: string;
    title?: string;
  };
}

export interface SearchableSelectGroup<TInfo = unknown> {
  label: string;
  icon?: React.ReactNode;
  iconId?: string;
  options: SearchableSelectOption<TInfo>[];
}

export interface SearchableSelectInfoCardContext<TInfo = unknown> {
  info: TInfo;
  infoId?: string;
  anchorRect: DOMRect;
  menuRect: DOMRect | null;
  isOpen: boolean;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

export interface SearchableSelectProps<TInfo = unknown> {
  value?: string;
  onChange?: (value: string) => void;
  isMulti?: boolean;
  selectedValues?: string[];
  onMultiChange?: (values: string[]) => void;
  groups?: SearchableSelectGroup<TInfo>[];
  options?: SearchableSelectOption<TInfo>[];
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  className?: string;
  buttonClassName?: string;
  menuClassName?: string;
  id?: string;
  label?: string;
  hint?: string;
  helpTip?: string;
  variant?: 'default' | 'card-tile';
  hideSearch?: boolean;
  multiTitle?: string;
  multiConfirmLabel?: string;
  clickToChangeHint?: string;
  infoAriaLabelPrefix?: string;
  renderOptionIcon?: (option: SearchableSelectOption<TInfo>, size: number) => React.ReactNode;
  renderGroupIcon?: (group: SearchableSelectGroup<TInfo>, size: number) => React.ReactNode;
  renderInfoCard?: (ctx: SearchableSelectInfoCardContext<TInfo>) => React.ReactNode;
}

type ZoomAwareElement = HTMLButtonElement & { currentCSSZoom?: number };

interface InfoCardSlotProps<TInfo> {
  renderInfoCard: (ctx: SearchableSelectInfoCardContext<TInfo>) => React.ReactNode;
  ctx: SearchableSelectInfoCardContext<TInfo>;
}

function InfoCardSlot<TInfo>({ renderInfoCard, ctx }: InfoCardSlotProps<TInfo>) {
  return <>{renderInfoCard(ctx)}</>;
}

export function SearchableSelect<TInfo = unknown>({
  value,
  onChange,
  isMulti = false,
  selectedValues,
  onMultiChange,
  groups,
  options,
  placeholder,
  searchPlaceholder,
  disabled = false,
  className = '',
  buttonClassName = '',
  menuClassName = '',
  id,
  label,
  hint,
  helpTip,
  variant = 'default',
  hideSearch = false,
  multiTitle,
  multiConfirmLabel,
  clickToChangeHint,
  infoAriaLabelPrefix,
  renderOptionIcon,
  renderGroupIcon,
  renderInfoCard,
}: SearchableSelectProps<TInfo>) {
  const { t } = useTranslation();
  const effectivePlaceholder = placeholder ?? t('select.placeholder', { defaultValue: 'Wybierz pozycję...' });
  const effectiveSearchPlaceholder =
    searchPlaceholder ?? t('select.searchPlaceholder', { defaultValue: 'Szukaj lub wpisz nazwę...' });
  const effectiveConfirmLabel = multiConfirmLabel ?? t('select.confirm', { defaultValue: 'Zatwierdź' });
  const effectiveClickHint =
    clickToChangeHint ?? t('select.clickToChangeHint', { defaultValue: 'Kliknij, aby otworzyć listę i wybrać inną opcję' });

  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const [menuCoords, setMenuCoords] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
    placement: 'bottom' | 'top';
  }>({
    top: 0,
    left: 0,
    width: 0,
    maxHeight: 500,
    placement: 'bottom',
  });

  const [menuRect, setMenuRect] = useState<DOMRect | null>(null);

  const [activeInfo, setActiveInfo] = useState<{
    info: TInfo;
    infoId?: string;
    anchorRect: DOMRect;
  } | null>(null);
  const infoHoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isInfoCardHoveredRef = useRef<boolean>(false);

  const handleOpenInfo = useCallback((info: TInfo, target: HTMLElement, infoId?: string) => {
    if (infoHoverTimerRef.current) {
      clearTimeout(infoHoverTimerRef.current);
      infoHoverTimerRef.current = null;
    }
    const rect = target.getBoundingClientRect();
    setActiveInfo({ info, infoId, anchorRect: rect });
  }, []);

  const handleCloseInfo = useCallback(() => {
    if (infoHoverTimerRef.current) {
      clearTimeout(infoHoverTimerRef.current);
    }
    infoHoverTimerRef.current = setTimeout(() => {
      if (!isInfoCardHoveredRef.current) {
        setActiveInfo(null);
      }
    }, 180);
  }, []);

  const handleInfoCardMouseEnter = useCallback(() => {
    isInfoCardHoveredRef.current = true;
    if (infoHoverTimerRef.current) {
      clearTimeout(infoHoverTimerRef.current);
      infoHoverTimerRef.current = null;
    }
  }, []);

  const handleInfoCardMouseLeave = useCallback(() => {
    isInfoCardHoveredRef.current = false;
    handleCloseInfo();
  }, [handleCloseInfo]);

  useEffect(() => {
    return () => {
      if (infoHoverTimerRef.current) {
        clearTimeout(infoHoverTimerRef.current);
      }
    };
  }, []);

  const updateMenuPosition = useCallback(() => {
    if (!buttonRef.current) return;
    const btn = buttonRef.current as ZoomAwareElement;
    const rect = btn.getBoundingClientRect();

    const zoom =
      (typeof btn.currentCSSZoom === 'number' && btn.currentCSSZoom > 0 ? btn.currentCSSZoom : undefined) ||
      (typeof document !== 'undefined'
        ? parseFloat(document.documentElement.style.zoom || window.getComputedStyle(document.documentElement).zoom)
        : 1) ||
      1;

    const margin = 16 * zoom;
    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const spaceAbove = rect.top - margin;

    const totalOpts = groups?.flatMap((g) => g.options).length || options?.length || 5;
    const estimatedHeight = hideSearch ? Math.min(450, totalOpts * 44 + 20) * zoom : 260 * zoom;

    const placement: 'bottom' | 'top' =
      spaceBelow < estimatedHeight && spaceAbove > spaceBelow ? 'top' : 'bottom';

    const availableSpace = placement === 'bottom' ? spaceBelow : spaceAbove;
    const visualMaxHeight = Math.max(
      220 * zoom,
      Math.min(availableSpace, Math.floor(window.innerHeight * 0.85), 750 * zoom)
    );

    const minVisualWidth = 320 * zoom;
    const visualWidth = Math.max(rect.width, minVisualWidth);

    let visualLeft = rect.left;
    const rightMargin = 12 * zoom;
    if (visualLeft + visualWidth > window.innerWidth - rightMargin) {
      visualLeft = Math.max(rightMargin, window.innerWidth - visualWidth - rightMargin);
    }

    const visualTop = placement === 'bottom' ? rect.bottom + 6 * zoom : rect.top - 6 * zoom;

    setMenuCoords({
      top: visualTop / zoom,
      left: visualLeft / zoom,
      width: visualWidth / zoom,
      maxHeight: visualMaxHeight / zoom,
      placement,
    });
  }, [hideSearch, groups, options]);

  useLayoutEffect(() => {
    if (isOpen) {
      updateMenuPosition();
      setMenuRect(menuRef.current ? menuRef.current.getBoundingClientRect() : null);
      window.addEventListener('resize', updateMenuPosition);
      window.addEventListener('scroll', updateMenuPosition, true);
      return () => {
        window.removeEventListener('resize', updateMenuPosition);
        window.removeEventListener('scroll', updateMenuPosition, true);
      };
    }
  }, [isOpen, updateMenuPosition, activeInfo]);

  const isValueMatch = useCallback((optValue: string, targetValue?: string): boolean => {
    if (!targetValue) return false;
    if (optValue === targetValue) return true;
    const cleanOpt = optValue.toLowerCase().replace(/[^a-z0-9]/g, '');
    const cleanTarget = targetValue.toLowerCase().replace(/[^a-z0-9]/g, '');
    return cleanOpt.length > 0 && cleanOpt === cleanTarget;
  }, []);

  const allOptions = useMemo<SearchableSelectOption<TInfo>[]>(() => {
    if (groups && groups.length > 0) {
      return groups.flatMap((g) => g.options);
    }
    return options || [];
  }, [groups, options]);

  const selectedOption = useMemo<SearchableSelectOption<TInfo> | null>(() => {
    if (!value) return null;
    return allOptions.find((opt) => isValueMatch(opt.value, value)) || null;
  }, [allOptions, value, isValueMatch]);

  const selectedOptions = useMemo<SearchableSelectOption<TInfo>[]>(() => {
    if (!isMulti || !selectedValues) return [];
    return allOptions.filter((opt) => selectedValues.some((sv) => isValueMatch(opt.value, sv)));
  }, [allOptions, isMulti, selectedValues, isValueMatch]);

  const filteredGroups = useMemo<SearchableSelectGroup<TInfo>[]>(() => {
    const q = searchQuery.trim().toLowerCase();

    const matchesQuery = (opt: SearchableSelectOption<TInfo>): boolean => {
      if (!q) return true;
      if (opt.label.toLowerCase().includes(q)) return true;
      if (opt.value.toLowerCase().includes(q)) return true;
      if (opt.description?.toLowerCase().includes(q)) return true;
      if (opt.badge?.toLowerCase().includes(q)) return true;
      if (opt.badges?.some((b) => b.text.toLowerCase().includes(q))) return true;
      if (opt.keywords?.some((k) => k.toLowerCase().includes(q))) return true;
      return false;
    };

    if (groups && groups.length > 0) {
      return groups
        .map((g) => ({
          ...g,
          options: g.options.filter(matchesQuery),
        }))
        .filter((g) => g.options.length > 0);
    }

    if (options && options.length > 0) {
      const filtered = options.filter(matchesQuery);
      return filtered.length > 0 ? [{ label: '', options: filtered }] : [];
    }

    return [];
  }, [groups, options, searchQuery]);

  const visibleOptions = useMemo(() => {
    return filteredGroups.flatMap((g) => g.options.filter((o) => !o.disabled));
  }, [filteredGroups]);

  const openMenu = useCallback(() => {
    updateMenuPosition();
    setSearchQuery('');
    const opts = allOptions.filter((o) => !o.disabled);
    const currentIdx = opts.findIndex((o) => isValueMatch(o.value, value));
    setHighlightedIndex(currentIdx >= 0 ? currentIdx : 0);
    setIsOpen(true);
  }, [allOptions, isValueMatch, updateMenuPosition, value]);

  const closeMenu = useCallback(() => {
    setIsOpen(false);
    setActiveInfo(null);
    setMenuRect(null);
  }, []);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        if (!hideSearch) {
          searchInputRef.current?.focus();
        } else {
          menuRef.current?.focus();
        }
        if (listRef.current) {
          const selectedEl = listRef.current.querySelector('[data-selected="true"]') as HTMLElement | null;
          if (selectedEl) {
            selectedEl.scrollIntoView({ block: 'nearest' });
          }
        }
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen, hideSearch]);

  useEffect(() => {
    if (!isOpen || !listRef.current) return;
    const highlightedEl = listRef.current.querySelector('[data-highlighted="true"]') as HTMLElement | null;
    if (highlightedEl) {
      highlightedEl.scrollIntoView({ block: 'nearest' });
    }
  }, [highlightedIndex, isOpen]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        closeMenu();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, closeMenu]);

  const handleToggle = () => {
    if (disabled) return;
    if (!isOpen) {
      openMenu();
    } else {
      closeMenu();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        openMenu();
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex((prev) => (prev < visibleOptions.length - 1 ? prev + 1 : 0));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : visibleOptions.length - 1));
        break;
      case 'Enter':
        e.preventDefault();
        if (visibleOptions[highlightedIndex]) {
          const opt = visibleOptions[highlightedIndex];
          if (isMulti) {
            if (opt.disabled) return;
            const current = selectedValues || [];
            const isAlready = current.includes(opt.value);
            const updated = isAlready
              ? current.length > 1
                ? current.filter((v) => v !== opt.value)
                : current
              : [...current, opt.value];
            onMultiChange?.(updated);
          } else {
            onChange?.(opt.value);
            closeMenu();
          }
        }
        break;
      case 'Escape':
        e.preventDefault();
        if (activeInfo) {
          setActiveInfo(null);
        } else {
          closeMenu();
        }
        break;
    }
  };

  const getBadgeStyle = (type?: SearchableSelectOption<TInfo>['badgeType']) => {
    switch (type) {
      case 'dll':
        return 'select-badge-dll';
      case 'free':
        return 'select-badge-free';
      case 'api':
        return 'select-badge-api';
      case 'offline':
        return 'select-badge-offline';
      case 'dynamic':
        return 'select-badge-dynamic';
      case 'ai':
        return 'select-badge-ai';
      case 'neural':
        return 'select-badge-neural';
      default:
        return 'select-badge-default';
    }
  };

  const resolveOptionIcon = (opt: SearchableSelectOption<TInfo>, size: number) =>
    opt.icon ?? (renderOptionIcon ? renderOptionIcon(opt, size) : null);

  const selectedIconNode = selectedOption ? resolveOptionIcon(selectedOption, variant === 'card-tile' ? 16 : 14) : null;

  return (
    <div className={`relative flex flex-col ${className}`} ref={containerRef}>
      {label && (
        <label htmlFor={id} className="form-label text-xs font-semibold mb-1.5 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <span>{label}</span>
            {helpTip && <HelpTip text={helpTip} side="bottom" align="left" />}
          </span>
        </label>
      )}

      {variant === 'card-tile' ? (
        <button
          ref={buttonRef}
          id={id}
          type="button"
          disabled={disabled}
          onClick={handleToggle}
          onKeyDown={handleKeyDown}
          title={
            selectedOption
              ? `${selectedOption.label}${selectedOption.badge ? ` [${selectedOption.badge}]` : ''}${
                  selectedOption.description ? `\n${selectedOption.description}` : ''
                }\n(${effectiveClickHint})`
              : effectivePlaceholder
          }
          className={`group w-full flex items-center justify-between gap-3 px-3 py-2 min-h-[50px] rounded-lg border text-left transition-all select-none ${
            isOpen
              ? 'border-[var(--accent)]/70 ring-1 ring-[var(--accent)]/25 bg-[var(--bg)] shadow-xs'
              : 'border-[var(--border)] hover:border-[var(--border-strong)] bg-[var(--bg)] hover:bg-[var(--bg)]/80 shadow-xs hover:border-[var(--accent)]/50'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} ${buttonClassName}`}
        >
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            {isMulti ? (
              <>
                <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-[var(--accent)]/15 border border-[var(--accent)]/30 text-[var(--accent)] shadow-xs">
                  <Layers size={16} />
                </div>
                <div className="flex flex-col min-w-0 flex-1 leading-tight">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-semibold text-[12.5px] text-[var(--fg-heading)] truncate">
                      {multiTitle ??
                        t('select.multiCount', {
                          count: selectedValues?.length || 0,
                          defaultValue: `Multi (${selectedValues?.length || 0})`,
                        })}
                    </span>
                    <span className="text-[9.5px] font-mono font-bold px-1.5 py-0.5 rounded border uppercase tracking-wider shrink-0 bg-[var(--accent)]/20 text-[var(--accent)] border-[var(--accent)]/35">
                      MULTI
                    </span>
                  </div>
                  <span className="text-[11px] text-[var(--fg-dim)] truncate block mt-0.5 opacity-90 leading-normal">
                    {selectedOptions.length > 0
                      ? selectedOptions.map((o) => o.label).join(', ')
                      : effectivePlaceholder}
                  </span>
                </div>
              </>
            ) : selectedOption ? (
              <>
                {selectedIconNode && (
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-[var(--bg)] border border-[var(--border)] shadow-xs">
                    {selectedIconNode}
                  </div>
                )}
                <div className="flex flex-col min-w-0 flex-1 leading-tight">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-semibold text-[12.5px] text-[var(--fg-heading)] truncate">
                      {selectedOption.label}
                    </span>
                    {selectedOption.badges && selectedOption.badges.length > 0 ? (
                      <div className="flex items-center gap-1 shrink-0 flex-wrap">
                        {selectedOption.badges.map((b, bIdx) => (
                          <span
                            key={bIdx}
                            title={b.title}
                            className={`text-[9.5px] font-mono font-bold px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0 leading-none ${getBadgeStyle(
                              b.type
                            )}`}
                          >
                            {b.text}
                          </span>
                        ))}
                      </div>
                    ) : selectedOption.badge ? (
                      <span
                        className={`text-[9.5px] font-mono font-bold px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0 leading-none ${getBadgeStyle(
                          selectedOption.badgeType
                        )}`}
                      >
                        {selectedOption.badge}
                      </span>
                    ) : null}
                  </div>
                  {selectedOption.description && (
                    <span className="text-[11px] text-[var(--fg-dim)] truncate block mt-0.5 opacity-90 leading-normal">
                      {selectedOption.description}
                    </span>
                  )}
                </div>
              </>
            ) : (
              <span className="text-xs text-[var(--fg-dim)]">{effectivePlaceholder}</span>
            )}
          </div>

          <ChevronDown
            size={15}
            className={`text-[var(--fg-dim)] group-hover:text-[var(--fg)] transition-transform duration-200 shrink-0 ${
              isOpen ? 'rotate-180 text-[var(--accent)]' : ''
            }`}
          />
        </button>
      ) : (
        <button
          ref={buttonRef}
          id={id}
          type="button"
          disabled={disabled}
          onClick={handleToggle}
          onKeyDown={handleKeyDown}
          title={
            selectedOption
              ? `${selectedOption.label}${selectedOption.badge ? ` [${selectedOption.badge}]` : ''}${
                  selectedOption.description ? ` - ${selectedOption.description}` : ''
                }`
              : effectivePlaceholder
          }
          className={`group w-full flex items-center justify-between gap-2 px-2.5 min-h-[36px] h-[36px] rounded-lg border text-left transition-all select-none ${
            isOpen
              ? 'border-[var(--accent)]/70 ring-1 ring-[var(--accent)]/25 bg-[var(--bg)] text-[var(--fg-heading)] shadow-xs'
              : 'border-[var(--border)] hover:border-[var(--border-strong)] bg-[var(--bg)] hover:bg-[var(--bg)]/80 text-[var(--fg)]'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} ${buttonClassName}`}
        >
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            {isMulti ? (
              <>
                <div className="w-6 h-6 rounded-md flex items-center justify-center shrink-0 bg-[var(--accent)]/15 border border-[var(--accent)]/30 text-[var(--accent)] shadow-xs overflow-hidden">
                  <Layers size={13} />
                </div>
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="text-xs font-semibold text-[var(--fg-heading)] truncate">
                    Multi ({selectedValues?.length || 0})
                  </span>
                  <span className="text-xs text-[var(--fg-dim)] truncate">
                    {selectedOptions.length > 0
                      ? selectedOptions.map((o) => o.label).join(', ')
                      : effectivePlaceholder}
                  </span>
                </div>
              </>
            ) : selectedOption ? (
              <>
                {selectedIconNode && (
                  <div className="w-6 h-6 rounded-md flex items-center justify-center shrink-0 bg-[var(--bg)] border border-[var(--border)] shadow-xs overflow-hidden">
                    {selectedIconNode}
                  </div>
                )}
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="text-xs font-semibold text-[var(--fg-heading)] truncate">
                    {selectedOption.label}
                  </span>
                  {selectedOption.badges && selectedOption.badges.length > 0 ? (
                    <div className="flex items-center gap-1 shrink-0 flex-wrap">
                      {selectedOption.badges.map((b, bIdx) => (
                        <span
                          key={bIdx}
                          title={b.title}
                          className={`text-[9.5px] px-2 py-0.5 rounded-full font-mono font-bold tracking-wider shrink-0 uppercase ${getBadgeStyle(
                            b.type
                          )}`}
                        >
                          {b.text}
                        </span>
                      ))}
                    </div>
                  ) : selectedOption.badge ? (
                    <span
                      className={`text-[9.5px] px-2 py-0.5 rounded-full font-mono font-bold tracking-wider shrink-0 uppercase ${getBadgeStyle(
                        selectedOption.badgeType
                      )}`}
                    >
                      {selectedOption.badge}
                    </span>
                  ) : null}
                </div>
              </>
            ) : (
              <span className="text-xs text-[var(--fg-dim)]">{effectivePlaceholder}</span>
            )}
          </div>

          <ChevronDown
            size={13}
            className={`text-[var(--fg-dim)] transition-transform duration-200 shrink-0 group-hover:text-[var(--fg)] ${
              isOpen ? 'rotate-180 text-[var(--accent)]' : ''
            }`}
          />
        </button>
      )}

      {hint && <span className="form-hint mt-1 text-[11px] text-[var(--fg-dim)]">{hint}</span>}

      {isOpen &&
        menuCoords.width > 0 &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            tabIndex={-1}
            onKeyDown={handleKeyDown}
            data-theme={document.documentElement.getAttribute('data-theme') || undefined}
            className={`fixed z-[99999] bg-[var(--menu-bg)] border border-[var(--border-strong)] rounded-xl overflow-hidden flex flex-col text-[var(--fg)] shadow-2xl backdrop-blur-md outline-none ${menuClassName}`}
            style={{
              top: `${menuCoords.top}px`,
              left: `${menuCoords.left}px`,
              width: `${menuCoords.width}px`,
              transform: menuCoords.placement === 'top' ? 'translateY(-100%)' : 'none',
              maxHeight: `${menuCoords.maxHeight}px`,
              boxShadow: 'var(--shadow-lg)',
            }}
          >
            {!hideSearch && (
              <div className="p-2.5 border-b border-[var(--border)] bg-[var(--menu-bg)] shrink-0">
                <div className="relative flex items-center">
                  <Search size={15} className="absolute left-3 text-[var(--fg-dim)] pointer-events-none" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setHighlightedIndex(0);
                    }}
                    onKeyDown={handleKeyDown}
                    placeholder={effectiveSearchPlaceholder}
                    className="w-full h-9 bg-[var(--bg)] border border-[var(--border)] rounded-lg pl-9 pr-9 text-xs text-[var(--fg-heading)] placeholder:text-[var(--fg-dim)]/70 focus:outline-none focus:border-[var(--accent)]/70 focus:ring-1 focus:ring-[var(--accent)]/20 transition-all"
                  />
                  {searchQuery ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSearchQuery('');
                        setHighlightedIndex(0);
                        searchInputRef.current?.focus();
                      }}
                      className="absolute right-2.5 text-[var(--fg-dim)] hover:text-[var(--fg-heading)] p-1 rounded-md hover:bg-[var(--panel-hover)] cursor-pointer transition-colors"
                      title={t('select.clearSearch', { defaultValue: 'Wyczyść wyszukiwanie' })}
                    >
                      <X size={13} />
                    </button>
                  ) : (
                    <span className="absolute right-3 text-[10px] font-mono text-[var(--fg-dim)]/50 pointer-events-none hidden sm:inline">
                      ESC
                    </span>
                  )}
                </div>
              </div>
            )}

            <div
              ref={listRef}
              className="searchable-select-menu-list flex-1 min-h-0 overflow-y-auto p-1.5 flex flex-col gap-0.5 bg-[var(--menu-bg)]"
            >
              {filteredGroups.length === 0 ? (
                <div className="py-8 text-center text-xs text-[var(--fg-dim)] flex flex-col items-center justify-center gap-2">
                  <Search size={22} className="opacity-30" />
                  <span>
                    {t('select.noMatches', {
                      query: searchQuery,
                      defaultValue: `Brak pozycji pasujących do "${searchQuery}"`,
                    })}
                  </span>
                </div>
              ) : (
                filteredGroups.map((group, groupIdx) => {
                  const groupIconNode = group.icon ?? (renderGroupIcon ? renderGroupIcon(group, 14) : null);
                  return (
                    <div
                      key={groupIdx}
                      className={`flex flex-col ${
                        groupIdx > 0 ? 'mt-3 pt-2.5 border-t border-[var(--border)]/70' : ''
                      }`}
                    >
                      {group.label && (
                        <div className="px-2.5 pt-2 pb-1.5 flex items-center justify-between select-none">
                          <span className="flex items-center gap-2">
                            {groupIconNode && <span className="text-[var(--accent)] shrink-0">{groupIconNode}</span>}
                            <span className="text-[12px] font-bold uppercase tracking-wider text-[var(--fg-heading)]">
                              {group.label}
                            </span>
                          </span>
                          <span className="text-[9.5px] px-2 py-0.5 rounded-full font-mono font-medium bg-[var(--control-bg)] text-[var(--fg-dim)] border border-[var(--border)]">
                            {group.options.length}
                          </span>
                        </div>
                      )}

                      <div className="flex flex-col gap-0.5">
                        {group.options.map((option) => {
                          const isSelected = isMulti
                            ? Boolean(selectedValues?.some((sv) => isValueMatch(option.value, sv)))
                            : isValueMatch(option.value, value);
                          const flatIdx = visibleOptions.findIndex((o) => o.value === option.value);
                          const isHighlighted = flatIdx === highlightedIndex;
                          const optionIconNode = resolveOptionIcon(option, 14);
                          const infoLabel = infoAriaLabelPrefix
                            ? `${infoAriaLabelPrefix} ${option.label}`
                            : t('select.infoAriaPrefix', {
                                label: option.label,
                                defaultValue: `Informacje o ${option.label}`,
                              });

                          return (
                            <button
                              key={option.value}
                              type="button"
                              disabled={option.disabled}
                              data-selected={isSelected}
                              data-highlighted={isHighlighted}
                              title={`${option.label}${option.badge ? ` [${option.badge}]` : ''}${
                                option.description ? `\n${option.description}` : ''
                              }`}
                              onClick={() => {
                                if (isMulti) {
                                  if (option.disabled) return;
                                  const current = selectedValues || [];
                                  const isAlready = current.includes(option.value);
                                  const updated = isAlready
                                    ? current.length > 1
                                      ? current.filter((v) => v !== option.value)
                                      : current
                                    : [...current, option.value];
                                  onMultiChange?.(updated);
                                } else {
                                  onChange?.(option.value);
                                  closeMenu();
                                }
                              }}
                              className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-lg text-left transition-all ${
                                isSelected
                                  ? 'bg-[var(--accent)]/15 text-[var(--fg-heading)] border border-[var(--accent)]/50 shadow-xs'
                                  : isHighlighted
                                  ? 'bg-[var(--panel-hover)] text-[var(--fg-heading)] border border-transparent'
                                  : 'hover:bg-[var(--panel-hover)] text-[var(--fg)] border border-transparent'
                              } ${option.disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                {optionIconNode && (
                                  <div
                                    className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 border transition-colors shadow-xs ${
                                      isSelected
                                        ? 'bg-[var(--accent)]/20 border-[var(--accent)]/40 text-[var(--accent)]'
                                        : 'bg-[var(--bg)] border-[var(--border)] text-[var(--fg-heading)]'
                                    }`}
                                  >
                                    {optionIconNode}
                                  </div>
                                )}

                                <div className="flex flex-col min-w-0 flex-1 justify-center leading-snug">
                                  <span className="text-xs font-semibold tracking-tight truncate leading-tight text-[var(--fg-heading)]">
                                    {option.label}
                                  </span>
                                  {option.description && (
                                    <span
                                      className={`text-[10.5px] truncate mt-0.5 leading-tight ${
                                        isSelected ? 'text-[var(--fg)] opacity-90' : 'text-[var(--fg-dim)]'
                                      }`}
                                    >
                                      {option.description}
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0 pl-1">
                                {option.infoData !== undefined && renderInfoCard && (
                                  <span
                                    role="button"
                                    tabIndex={0}
                                    aria-label={infoLabel}
                                    onMouseEnter={(e) =>
                                      handleOpenInfo(option.infoData as TInfo, e.currentTarget, option.infoId)
                                    }
                                    onMouseLeave={handleCloseInfo}
                                    onFocus={(e) =>
                                      handleOpenInfo(option.infoData as TInfo, e.currentTarget, option.infoId)
                                    }
                                    onBlur={handleCloseInfo}
                                    onMouseDown={(e) => {
                                      e.stopPropagation();
                                    }}
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      const optKey = option.infoId ?? option.value;
                                      const activeKey = activeInfo?.infoId;
                                      if (activeInfo && optKey && activeKey === optKey) {
                                        setActiveInfo(null);
                                      } else {
                                        handleOpenInfo(
                                          option.infoData as TInfo,
                                          e.currentTarget,
                                          optKey
                                        );
                                      }
                                    }}
                                    className="w-5 h-5 rounded-full flex items-center justify-center text-[var(--fg-dim)] hover:text-[var(--accent)] hover:bg-[var(--accent)]/20 border border-transparent hover:border-[var(--accent)]/30 transition-all cursor-help shrink-0"
                                    title=""
                                  >
                                    <Info size={13.5} className="shrink-0" />
                                  </span>
                                )}

                                {option.badges && option.badges.length > 0 ? (
                                  <div className="flex items-center gap-1 shrink-0">
                                    {option.badges.map((b, bIdx) => (
                                      <span
                                        key={bIdx}
                                        title={b.title}
                                        className={`text-[9px] px-2 py-0.5 rounded-full font-mono font-bold tracking-wider uppercase leading-none shrink-0 ${getBadgeStyle(
                                          b.type
                                        )}`}
                                      >
                                        {b.text}
                                      </span>
                                    ))}
                                  </div>
                                ) : option.badge ? (
                                  <span
                                    className={`text-[9px] px-2 py-0.5 rounded-full font-mono font-bold tracking-wider uppercase leading-none shrink-0 ${getBadgeStyle(
                                      option.badgeType
                                    )}`}
                                  >
                                    {option.badge}
                                  </span>
                                ) : null}

                                <div className="w-4 h-4 flex items-center justify-center shrink-0">
                                  {isSelected && (
                                    <Check size={14} strokeWidth={2.5} className="text-[var(--accent)]" />
                                  )}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {isMulti && (
              <div className="p-2 border-t border-[var(--border)] bg-[var(--menu-bg)] flex items-center justify-between text-xs shrink-0 select-none">
                <span className="text-[11px] text-[var(--fg-dim)]">
                  {t('select.multiCount', {
                    count: selectedValues?.length || 0,
                    defaultValue: `Wybrane pozycje: ${selectedValues?.length || 0}`,
                  })}
                </span>
                <button
                  type="button"
                  onClick={closeMenu}
                  className="px-3 py-1 rounded-md bg-[var(--accent)] text-white text-[11px] font-semibold hover:opacity-90 transition-all cursor-pointer shadow-xs"
                >
                  {effectiveConfirmLabel}
                </button>
              </div>
            )}
          </div>,
          document.body
        )}

      {activeInfo && renderInfoCard && (
        <InfoCardSlot
          renderInfoCard={renderInfoCard}
          ctx={{
            info: activeInfo.info,
            infoId: activeInfo.infoId,
            anchorRect: activeInfo.anchorRect,
            menuRect,
            isOpen: Boolean(activeInfo),
            onMouseEnter: handleInfoCardMouseEnter,
            onMouseLeave: handleInfoCardMouseLeave,
          }}
        />
      )}
    </div>
  );
}
