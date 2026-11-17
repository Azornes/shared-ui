import React from 'react';
import { RefreshCw } from 'lucide-react';

export interface ProgressBarProps {
  percent: number;
  label?: string;
  sublabel?: string;
  rightLabel?: string;
  isActive?: boolean;
  bytesLoaded?: number;
  bytesTotal?: number;
  variant?: 'bar' | 'card';
  className?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  percent,
  label,
  sublabel,
  rightLabel,
  isActive = true,
  bytesLoaded,
  bytesTotal,
  variant = 'card',
  className = '',
}) => {
  const clamped = Math.min(100, Math.max(0, Number.isFinite(percent) ? percent : 0));
  const displayRight = rightLabel ?? `${clamped.toFixed(1)}%`;

  if (variant === 'bar') {
    return (
      <div className={`space-y-1.5 ${className}`}>
        {(label || rightLabel !== undefined) && (
          <div className="flex items-center justify-between gap-2 text-xs">
            {label && <span className="font-medium text-[var(--fg-heading)] truncate">{label}</span>}
            <span className="font-mono text-xs text-[var(--fg-heading)] font-medium shrink-0">
              {displayRight}
            </span>
          </div>
        )}
        <div className="w-full h-2 bg-[var(--panel)] rounded-full overflow-hidden border border-[var(--border)]">
          <div
            className="h-full bg-[var(--accent)] transition-all duration-200"
            style={{ width: `${clamped}%` }}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`rounded-lg border border-[var(--accent)]/40 bg-[var(--accent)]/[0.06] p-3.5 text-xs space-y-2.5 ${className}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {isActive && <RefreshCw size={14} className="animate-spin text-[var(--accent)] shrink-0" />}
          {label && (
            <span className="font-medium text-[var(--fg-heading)] truncate">{label}</span>
          )}
        </div>
        <span className="font-mono text-xs text-[var(--fg-heading)] font-medium shrink-0">
          {displayRight}
        </span>
      </div>

      {sublabel && <p className="text-[11px] text-[var(--fg-dim)] truncate">{sublabel}</p>}

      <div className="w-full h-2 bg-[var(--panel)] rounded-full overflow-hidden border border-[var(--border)]">
        <div
          className="h-full bg-[var(--accent)] transition-all duration-200"
          style={{ width: `${clamped}%` }}
        />
      </div>

      {typeof bytesLoaded === 'number' && typeof bytesTotal === 'number' && bytesTotal > 0 && (
        <div className="flex items-center justify-end text-[11px] font-mono text-[var(--fg-dim)]">
          <span>
            {(bytesLoaded / (1024 * 1024)).toFixed(1)} MB /{' '}
            {(bytesTotal / (1024 * 1024)).toFixed(1)} MB
          </span>
        </div>
      )}
    </div>
  );
};
