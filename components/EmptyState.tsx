import React from 'react';

export interface EmptyStateProps {
  /** Optional icon element rendered inside a subtle badge */
  icon?: React.ReactNode;
  /** Primary empty-state heading */
  title: string;
  /** Optional explanatory subtitle */
  description?: string;
  /** Optional primary/secondary CTA node (button, link, etc.) */
  action?: React.ReactNode;
  /** Compact vertical padding variant for narrow cards or panels */
  compact?: boolean;
  /** Optional extra className */
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  compact = false,
  className = '',
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center rounded-xl border border-dashed border-[var(--border)] bg-[var(--control-bg)]/25 ${
        compact ? 'px-4 py-6' : 'px-6 py-12'
      } ${className}`.trim()}
    >
      {icon && (
        <div
          className={`flex items-center justify-center rounded-xl bg-[var(--control-bg)] border border-[var(--border)] text-[var(--fg-dim)] ${
            compact ? 'w-10 h-10 mb-2.5' : 'w-12 h-12 mb-3.5'
          }`}
        >
          {icon}
        </div>
      )}
      <h3
        className={`font-semibold text-[var(--fg-heading)] ${
          compact ? 'text-xs' : 'text-sm'
        }`}
      >
        {title}
      </h3>
      {description && (
        <p className="text-xs text-[var(--fg-dim)] mt-1 max-w-md leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className={compact ? 'mt-3' : 'mt-4'}>{action}</div>}
    </div>
  );
};
