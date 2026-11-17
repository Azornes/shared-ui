import React from 'react';
import { CircleHelp } from 'lucide-react';

export interface HelpTipProps {
  text: string;
  size?: number;
  className?: string;
  side?: 'top' | 'bottom';
  positionPreference?: 'above' | 'below';
  align?: 'left' | 'center' | 'right';
}

export const HelpTip: React.FC<HelpTipProps> = ({
  text,
  className = '',
  size = 12.5,
  side,
  positionPreference,
  align: _align,
}) => {
  const effectivePosition =
    positionPreference || (side === 'bottom' ? 'below' : side === 'top' ? 'above' : undefined);

  return (
    <span
      className={`help-tooltip-wrap ${className}`}
      data-tooltip={text}
      {...(effectivePosition ? { 'data-tooltip-position': effectivePosition } : {})}
      tabIndex={0}
      aria-label={text}
      onMouseDown={(e) => {
        // Prevent clicking label from checking/unchecking inputs or losing focus
        e.stopPropagation();
      }}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <CircleHelp size={size} className="help-tooltip-icon" />
    </span>
  );
};

export default HelpTip;
