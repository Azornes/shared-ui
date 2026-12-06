import React, { useId } from 'react';

export interface SwitchProps {
  /** Whether the toggle switch is on */
  checked: boolean;
  /** Callback fired with the new boolean state */
  onChange: (checked: boolean) => void;
  /** Disable interactions */
  disabled?: boolean;
  /** Optional visible label shown beside the switch */
  label?: string;
  /** Optional helper description rendered beneath the label */
  description?: string;
  /** Accessible label when no visible label is provided */
  ariaLabel?: string;
  /** Optional explicit HTML id */
  id?: string;
  /** Optional extra className for the outer wrapper */
  className?: string;
}

export const Switch: React.FC<SwitchProps> = ({
  checked,
  onChange,
  disabled = false,
  label,
  description,
  ariaLabel,
  id,
  className = '',
}) => {
  const autoId = useId();
  const inputId = id ?? autoId;

  const toggleEl = (
    <label
      htmlFor={inputId}
      className={`switch shrink-0 ${disabled ? 'opacity-50 pointer-events-none' : ''}`}
    >
      <input
        id={inputId}
        type="checkbox"
        role="switch"
        aria-checked={checked}
        aria-label={label ? undefined : ariaLabel}
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="switch-track" />
    </label>
  );

  if (!label && !description) {
    return <span className={`inline-flex items-center ${className}`.trim()}>{toggleEl}</span>;
  }

  return (
    <div className={`inline-flex items-center gap-3 ${className}`.trim()}>
      {toggleEl}
      <label
        htmlFor={inputId}
        className={`flex flex-col select-none ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        {label && (
          <span className="text-xs font-medium text-[var(--fg-heading)] leading-snug">
            {label}
          </span>
        )}
        {description && (
          <span className="text-[11px] text-[var(--fg-dim)] leading-snug mt-0.5">
            {description}
          </span>
        )}
      </label>
    </div>
  );
};
