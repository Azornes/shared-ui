import React from 'react';
import { ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { HelpTip } from './HelpTip.tsx';

export interface CollapsibleCardProps {
  icon?: React.ReactNode;
  title: React.ReactNode;
  tooltipText?: string;
  badge?: React.ReactNode;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  headerClassName?: string;
  bodyClassName?: string;
}

export const CollapsibleCard: React.FC<CollapsibleCardProps> = ({
  icon,
  title,
  tooltipText,
  badge,
  isCollapsed,
  onToggleCollapse,
  headerActions,
  children,
  className = '',
  headerClassName = '',
  bodyClassName = '',
}) => {
  const { t } = useTranslation();
  const toggleText = isCollapsed
    ? t('collapsible.expand', { defaultValue: 'Rozwiń' })
    : t('collapsible.collapse', { defaultValue: 'Zwiń' });

  return (
    <div className={`settings-card full-width ${className}`.trim()}>
      <div
        className={`settings-card-header cursor-pointer select-none hover:bg-[var(--panel-hover)] transition-colors ${
          isCollapsed ? '!border-b-0' : ''
        } ${headerClassName}`.trim()}
        onClick={onToggleCollapse}
      >
        <div className="settings-card-title">
          {icon}
          <h3>{title}</h3>
          {tooltipText && <HelpTip text={tooltipText} side="bottom" align="left" />}
          {badge}
        </div>
        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          {headerActions}
          <button
            type="button"
            onClick={onToggleCollapse}
            className="p-1 rounded hover:bg-[var(--control-bg)] text-[var(--fg-dim)] hover:text-[var(--fg)] transition-colors cursor-pointer flex items-center gap-1 text-xs"
            title={toggleText}
            aria-expanded={!isCollapsed}
          >
            <span className="text-[11px] hidden sm:inline text-[var(--fg-dim)] font-medium">
              {toggleText}
            </span>
            <ChevronDown
              size={15}
              className={`transition-transform duration-200 ${
                isCollapsed ? '' : 'rotate-180 text-[var(--accent)]'
              }`}
            />
          </button>
        </div>
      </div>
      {!isCollapsed && (
        <div className={`settings-card-body ${bodyClassName}`.trim()}>{children}</div>
      )}
    </div>
  );
};
