import React, { useId } from 'react';
import { Globe } from 'lucide-react';

export interface FlagIconProps {
  size?: number;
  className?: string;
  style?: React.CSSProperties;
  variant?: 'circle' | 'squircle' | 'rectangle';
}

const baseStyle = (variant: 'circle' | 'squircle' | 'rectangle', _size: number, style?: React.CSSProperties): React.CSSProperties => {
  if (variant === 'circle') {
    return {
      borderRadius: '50%',
      overflow: 'hidden',
      flexShrink: 0,
      display: 'inline-block',
      verticalAlign: 'middle',
      boxShadow: '0 1px 3px rgba(0, 0, 0, 0.4)',
      ...style,
    };
  }
  if (variant === 'squircle') {
    return {
      borderRadius: 4,
      overflow: 'hidden',
      flexShrink: 0,
      display: 'inline-block',
      verticalAlign: 'middle',
      boxShadow: '0 1px 3px rgba(0, 0, 0, 0.35)',
      ...style,
    };
  }
  return {
    borderRadius: 2,
    overflow: 'hidden',
    flexShrink: 0,
    display: 'inline-block',
    verticalAlign: 'middle',
    boxShadow: '0 1px 2px rgba(0, 0, 0, 0.3)',
    ...style,
  };
};

/**
 * Poland vector flag badge 
 */
export const PlFlagIcon: React.FC<FlagIconProps> = ({ size = 18, variant = 'circle', className = '', style }) => {
  const clipId = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} style={baseStyle(variant, size, style)} aria-label="Poland">
      <defs>
        <clipPath id={clipId}><circle cx="10" cy="10" r="10" /></clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="20" height="10" fill="#FFFFFF" />
        <rect y="10" width="20" height="10" fill="#DC143C" />
      </g>
      <circle cx="10" cy="10" r="9.5" fill="none" stroke="rgba(255, 255, 255, 0.25)" strokeWidth="1" />
    </svg>
  );
};

/**
 * United Kingdom (Union Jack) vector flag badge 
 */
export const GbFlagIcon: React.FC<FlagIconProps> = ({ size = 18, variant = 'circle', className = '', style }) => {
  const clipId = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} style={baseStyle(variant, size, style)} aria-label="United Kingdom">
      <defs>
        <clipPath id={clipId}><circle cx="10" cy="10" r="10" /></clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="20" height="20" fill="#012169" />
        <path d="M0 0L20 20M20 0L0 20" stroke="#FFFFFF" strokeWidth="3.2" />
        <path d="M0 0L20 20M20 0L0 20" stroke="#C8102E" strokeWidth="1.6" />
        <path d="M10 0V20M0 10H20" stroke="#FFFFFF" strokeWidth="5.5" />
        <path d="M10 0V20M0 10H20" stroke="#C8102E" strokeWidth="3.2" />
      </g>
      <circle cx="10" cy="10" r="9.5" fill="none" stroke="rgba(255, 255, 255, 0.25)" strokeWidth="1" />
    </svg>
  );
};

/**
 * United States vector flag badge 
 */
export const UsFlagIcon: React.FC<FlagIconProps> = ({ size = 18, variant = 'circle', className = '', style }) => {
  const clipId = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} style={baseStyle(variant, size, style)} aria-label="USA">
      <defs>
        <clipPath id={clipId}><circle cx="10" cy="10" r="10" /></clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="20" height="20" fill="#B22234" />
        <path d="M0 3.08h20M0 6.15h20M0 9.23h20M0 12.31h20M0 15.38h20M0 18.46h20" stroke="#FFFFFF" strokeWidth="1.54" />
        <rect width="9.6" height="10.8" fill="#3C3B6E" />
        <circle cx="2.4" cy="2.5" r="0.8" fill="#FFFFFF" />
        <circle cx="5.2" cy="2.5" r="0.8" fill="#FFFFFF" />
        <circle cx="8.0" cy="2.5" r="0.8" fill="#FFFFFF" />
        <circle cx="3.8" cy="5.4" r="0.8" fill="#FFFFFF" />
        <circle cx="6.6" cy="5.4" r="0.8" fill="#FFFFFF" />
        <circle cx="2.4" cy="8.3" r="0.8" fill="#FFFFFF" />
        <circle cx="5.2" cy="8.3" r="0.8" fill="#FFFFFF" />
        <circle cx="8.0" cy="8.3" r="0.8" fill="#FFFFFF" />
      </g>
      <circle cx="10" cy="10" r="9.5" fill="none" stroke="rgba(255, 255, 255, 0.22)" strokeWidth="1" />
    </svg>
  );
};

/**
 * China vector flag badge 
 */
export const ZhFlagIcon: React.FC<FlagIconProps> = ({ size = 18, variant = 'circle', className = '', style }) => {
  const clipId = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} style={baseStyle(variant, size, style)} aria-label="China">
      <defs>
        <clipPath id={clipId}><circle cx="10" cy="10" r="10" /></clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="20" height="20" fill="#DE2910" />
        {/* Large Star */}
        <polygon points="5,2.5 5.9,4.5 8,4.5 6.3,5.8 7,7.8 5,6.5 3,7.8 3.7,5.8 2,4.5 4.1,4.5" fill="#FFDE00" />
        {/* Small Stars */}
        <circle cx="9.2" cy="2.8" r="0.9" fill="#FFDE00" />
        <circle cx="10.8" cy="4.5" r="0.9" fill="#FFDE00" />
        <circle cx="10.8" cy="7.2" r="0.9" fill="#FFDE00" />
        <circle cx="9.2" cy="9.0" r="0.9" fill="#FFDE00" />
      </g>
      <circle cx="10" cy="10" r="9.5" fill="none" stroke="rgba(255, 255, 255, 0.2)" strokeWidth="1" />
    </svg>
  );
};

/**
 * Japan vector flag badge 
 */
export const JaFlagIcon: React.FC<FlagIconProps> = ({ size = 18, variant = 'circle', className = '', style }) => {
  const clipId = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} style={baseStyle(variant, size, style)} aria-label="Japan">
      <defs>
        <clipPath id={clipId}><circle cx="10" cy="10" r="10" /></clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="20" height="20" fill="#FFFFFF" />
        <circle cx="10" cy="10" r="4.8" fill="#BC002D" />
      </g>
      <circle cx="10" cy="10" r="9.5" fill="none" stroke="rgba(0, 0, 0, 0.15)" strokeWidth="1" />
    </svg>
  );
};

/**
 * South Korea vector flag badge 
 */
export const KoFlagIcon: React.FC<FlagIconProps> = ({ size = 18, variant = 'circle', className = '', style }) => {
  const clipId = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} style={baseStyle(variant, size, style)} aria-label="South Korea">
      <defs>
        <clipPath id={clipId}><circle cx="10" cy="10" r="10" /></clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="20" height="20" fill="#FFFFFF" />
        <circle cx="10" cy="10" r="4.5" fill="#0047A0" />
        <path d="M10 5.5a4.5 4.5 0 0 0 0 9c2.5 0 2.5-4.5 0-4.5s-2.5-4.5 0-4.5z" fill="#CD2E3A" />
        {/* Trigram accents */}
        <rect x="2.5" y="4" width="2" height="0.8" transform="rotate(45 2.5 4)" fill="#18181B" />
        <rect x="15" y="4" width="2" height="0.8" transform="rotate(-45 15 4)" fill="#18181B" />
        <rect x="2.5" y="15" width="2" height="0.8" transform="rotate(-45 2.5 15)" fill="#18181B" />
        <rect x="15" y="15" width="2" height="0.8" transform="rotate(45 15 15)" fill="#18181B" />
      </g>
      <circle cx="10" cy="10" r="9.5" fill="none" stroke="rgba(0, 0, 0, 0.15)" strokeWidth="1" />
    </svg>
  );
};

/**
 * Germany vector flag badge 
 */
export const DeFlagIcon: React.FC<FlagIconProps> = ({ size = 18, variant = 'circle', className = '', style }) => {
  const clipId = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} style={baseStyle(variant, size, style)} aria-label="Germany">
      <defs>
        <clipPath id={clipId}><circle cx="10" cy="10" r="10" /></clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="20" height="6.67" fill="#18181B" />
        <rect y="6.67" width="20" height="6.67" fill="#DD0000" />
        <rect y="13.34" width="20" height="6.67" fill="#FFCE00" />
      </g>
      <circle cx="10" cy="10" r="9.5" fill="none" stroke="rgba(255, 255, 255, 0.2)" strokeWidth="1" />
    </svg>
  );
};

/**
 * France vector flag badge 
 */
export const FrFlagIcon: React.FC<FlagIconProps> = ({ size = 18, variant = 'circle', className = '', style }) => {
  const clipId = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} style={baseStyle(variant, size, style)} aria-label="France">
      <defs>
        <clipPath id={clipId}><circle cx="10" cy="10" r="10" /></clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="6.67" height="20" fill="#002395" />
        <rect x="6.67" width="6.67" height="20" fill="#FFFFFF" />
        <rect x="13.34" width="6.67" height="20" fill="#ED2939" />
      </g>
      <circle cx="10" cy="10" r="9.5" fill="none" stroke="rgba(255, 255, 255, 0.2)" strokeWidth="1" />
    </svg>
  );
};

/**
 * Spain vector flag badge 
 */
export const EsFlagIcon: React.FC<FlagIconProps> = ({ size = 18, variant = 'circle', className = '', style }) => {
  const clipId = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} style={baseStyle(variant, size, style)} aria-label="Spain">
      <defs>
        <clipPath id={clipId}><circle cx="10" cy="10" r="10" /></clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="20" height="5" fill="#AA151B" />
        <rect y="5" width="20" height="10" fill="#F1BF00" />
        <rect y="15" width="20" height="5" fill="#AA151B" />
        {/* Emblem accent */}
        <circle cx="6" cy="10" r="2.2" fill="#AA151B" fillOpacity="0.8" />
      </g>
      <circle cx="10" cy="10" r="9.5" fill="none" stroke="rgba(255, 255, 255, 0.2)" strokeWidth="1" />
    </svg>
  );
};

/**
 * Italy vector flag badge 
 */
export const ItFlagIcon: React.FC<FlagIconProps> = ({ size = 18, variant = 'circle', className = '', style }) => {
  const clipId = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} style={baseStyle(variant, size, style)} aria-label="Italy">
      <defs>
        <clipPath id={clipId}><circle cx="10" cy="10" r="10" /></clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="6.67" height="20" fill="#009246" />
        <rect x="6.67" width="6.67" height="20" fill="#FFFFFF" />
        <rect x="13.34" width="6.67" height="20" fill="#CE2B37" />
      </g>
      <circle cx="10" cy="10" r="9.5" fill="none" stroke="rgba(255, 255, 255, 0.2)" strokeWidth="1" />
    </svg>
  );
};

/**
 * Russia vector flag badge 
 */
export const RuFlagIcon: React.FC<FlagIconProps> = ({ size = 18, variant = 'circle', className = '', style }) => {
  const clipId = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} style={baseStyle(variant, size, style)} aria-label="Russia">
      <defs>
        <clipPath id={clipId}><circle cx="10" cy="10" r="10" /></clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="20" height="6.67" fill="#FFFFFF" />
        <rect y="6.67" width="20" height="6.67" fill="#0039A6" />
        <rect y="13.34" width="20" height="6.67" fill="#D52B1E" />
      </g>
      <circle cx="10" cy="10" r="9.5" fill="none" stroke="rgba(255, 255, 255, 0.2)" strokeWidth="1" />
    </svg>
  );
};

/**
 * Ukraine vector flag badge 
 */
export const UkFlagIcon: React.FC<FlagIconProps> = ({ size = 18, variant = 'circle', className = '', style }) => {
  const clipId = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} style={baseStyle(variant, size, style)} aria-label="Ukraine">
      <defs>
        <clipPath id={clipId}><circle cx="10" cy="10" r="10" /></clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="20" height="10" fill="#005BBB" />
        <rect y="10" width="20" height="10" fill="#FFD500" />
      </g>
      <circle cx="10" cy="10" r="9.5" fill="none" stroke="rgba(255, 255, 255, 0.2)" strokeWidth="1" />
    </svg>
  );
};

/**
 * Portugal vector flag badge 
 */
export const PtFlagIcon: React.FC<FlagIconProps> = ({ size = 18, variant = 'circle', className = '', style }) => {
  const clipId = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} style={baseStyle(variant, size, style)} aria-label="Portugal">
      <defs>
        <clipPath id={clipId}><circle cx="10" cy="10" r="10" /></clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="8" height="20" fill="#046A38" />
        <rect x="8" width="12" height="20" fill="#DA291C" />
        <circle cx="8" cy="10" r="2.8" fill="#FFC72C" />
        <circle cx="8" cy="10" r="1.5" fill="#DA291C" />
      </g>
      <circle cx="10" cy="10" r="9.5" fill="none" stroke="rgba(255, 255, 255, 0.2)" strokeWidth="1" />
    </svg>
  );
};

/**
 * Czech Republic vector flag badge 
 */
export const CsFlagIcon: React.FC<FlagIconProps> = ({ size = 18, variant = 'circle', className = '', style }) => {
  const clipId = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} style={baseStyle(variant, size, style)} aria-label="Czech Republic">
      <defs>
        <clipPath id={clipId}><circle cx="10" cy="10" r="10" /></clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="20" height="10" fill="#FFFFFF" />
        <rect y="10" width="20" height="10" fill="#D7141A" />
        <polygon points="0,0 10,10 0,20" fill="#11457E" />
      </g>
      <circle cx="10" cy="10" r="9.5" fill="none" stroke="rgba(255, 255, 255, 0.2)" strokeWidth="1" />
    </svg>
  );
};

/**
 * Netherlands vector flag badge 
 */
export const NlFlagIcon: React.FC<FlagIconProps> = ({ size = 18, variant = 'circle', className = '', style }) => {
  const clipId = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} style={baseStyle(variant, size, style)} aria-label="Netherlands">
      <defs>
        <clipPath id={clipId}><circle cx="10" cy="10" r="10" /></clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="20" height="6.67" fill="#AE1C28" />
        <rect y="6.67" width="20" height="6.67" fill="#FFFFFF" />
        <rect y="13.34" width="20" height="6.67" fill="#21468B" />
      </g>
      <circle cx="10" cy="10" r="9.5" fill="none" stroke="rgba(255, 255, 255, 0.2)" strokeWidth="1" />
    </svg>
  );
};

/**
 * Turkey vector flag badge 
 */
export const TrFlagIcon: React.FC<FlagIconProps> = ({ size = 18, variant = 'circle', className = '', style }) => {
  const clipId = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} style={baseStyle(variant, size, style)} aria-label="Turkey">
      <defs>
        <clipPath id={clipId}><circle cx="10" cy="10" r="10" /></clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="20" height="20" fill="#E30A17" />
        <circle cx="8.5" cy="10" r="4.2" fill="#FFFFFF" />
        <circle cx="9.6" cy="10" r="3.4" fill="#E30A17" />
        <polygon points="12.5,10 14.5,10.6 13.2,11.8 13.8,13.5 12.5,12.4 11.2,13.5 11.8,11.8 10.5,10.6 12.5,10" fill="#FFFFFF" />
      </g>
      <circle cx="10" cy="10" r="9.5" fill="none" stroke="rgba(255, 255, 255, 0.2)" strokeWidth="1" />
    </svg>
  );
};

/**
 * Sweden vector flag badge 
 */
export const SvFlagIcon: React.FC<FlagIconProps> = ({ size = 18, variant = 'circle', className = '', style }) => {
  const clipId = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} style={baseStyle(variant, size, style)} aria-label="Sweden">
      <defs>
        <clipPath id={clipId}><circle cx="10" cy="10" r="10" /></clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="20" height="20" fill="#006AA7" />
        <rect x="6" width="3.5" height="20" fill="#FECC00" />
        <rect y="8.2" width="20" height="3.5" fill="#FECC00" />
      </g>
      <circle cx="10" cy="10" r="9.5" fill="none" stroke="rgba(255, 255, 255, 0.2)" strokeWidth="1" />
    </svg>
  );
};

/**
 * Arabic (Saudi Arabia) vector flag badge 
 */
export const ArFlagIcon: React.FC<FlagIconProps> = ({ size = 18, variant = 'circle', className = '', style }) => {
  const clipId = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} style={baseStyle(variant, size, style)} aria-label="Arabic">
      <defs>
        <clipPath id={clipId}><circle cx="10" cy="10" r="10" /></clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="20" height="20" fill="#006C35" />
        <path d="M5 8.5h10M10 5.5v5M5 13.5h10" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" />
      </g>
      <circle cx="10" cy="10" r="9.5" fill="none" stroke="rgba(255, 255, 255, 0.2)" strokeWidth="1" />
    </svg>
  );
};

/**
 * India (Hindi) vector flag badge 
 */
export const HiFlagIcon: React.FC<FlagIconProps> = ({ size = 18, variant = 'circle', className = '', style }) => {
  const clipId = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} style={baseStyle(variant, size, style)} aria-label="India">
      <defs>
        <clipPath id={clipId}><circle cx="10" cy="10" r="10" /></clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="20" height="6.67" fill="#FF9933" />
        <rect y="6.67" width="20" height="6.67" fill="#FFFFFF" />
        <rect y="13.34" width="20" height="6.67" fill="#138808" />
        <circle cx="10" cy="10" r="2.2" stroke="#000080" strokeWidth="0.8" fill="none" />
      </g>
      <circle cx="10" cy="10" r="9.5" fill="none" stroke="rgba(255, 255, 255, 0.2)" strokeWidth="1" />
    </svg>
  );
};

/**
 * Auto-detect Globe badge 
 */
export const AutoFlagIcon: React.FC<FlagIconProps> = ({ size = 18, variant = 'circle', className = '', style }) => {
  const clipId = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} style={baseStyle(variant, size, style)} aria-label="Auto">
      <defs>
        <clipPath id={clipId}><circle cx="10" cy="10" r="10" /></clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="20" height="20" fill="#0284C7" />
        <circle cx="10" cy="10" r="8" stroke="#FFFFFF" strokeWidth="1.2" fill="none" />
        <ellipse cx="10" cy="10" rx="4" ry="8" stroke="#FFFFFF" strokeWidth="1.2" fill="none" />
        <path d="M2 10H18M3.5 5.5H16.5M3.5 14.5H16.5" stroke="#FFFFFF" strokeWidth="1.1" />
      </g>
      <circle cx="10" cy="10" r="9.5" fill="none" stroke="rgba(255, 255, 255, 0.3)" strokeWidth="1" />
    </svg>
  );
};

/**
 * Universal Locale Flag Icon Resolver
 */
export const LocaleFlagIcon: React.FC<FlagIconProps & { code?: string }> = ({
  code = '',
  size = 18,
  variant = 'circle',
  className,
  style,
}) => {
  const c = code.toLowerCase().trim();

  if (c === 'auto' || c === 'wykryj' || c === 'all') {
    return <AutoFlagIcon size={size} variant={variant} className={className} style={style} />;
  }
  if (c === 'pl' || c.startsWith('pl-') || c === 'pol') {
    return <PlFlagIcon size={size} variant={variant} className={className} style={style} />;
  }
  if (c === 'en' || c.startsWith('en-') || c === 'eng' || c === 'gb') {
    return <GbFlagIcon size={size} variant={variant} className={className} style={style} />;
  }
  if (c === 'us') {
    return <UsFlagIcon size={size} variant={variant} className={className} style={style} />;
  }
  if (c === 'zh' || c.startsWith('zh-') || c === 'chi' || c === 'cn') {
    return <ZhFlagIcon size={size} variant={variant} className={className} style={style} />;
  }
  if (c === 'ja' || c.startsWith('ja-') || c === 'jpn' || c === 'jp') {
    return <JaFlagIcon size={size} variant={variant} className={className} style={style} />;
  }
  if (c === 'ko' || c.startsWith('ko-') || c === 'kor' || c === 'kr') {
    return <KoFlagIcon size={size} variant={variant} className={className} style={style} />;
  }
  if (c === 'de' || c.startsWith('de-') || c === 'deu' || c === 'ger') {
    return <DeFlagIcon size={size} variant={variant} className={className} style={style} />;
  }
  if (c === 'fr' || c.startsWith('fr-') || c === 'fra' || c === 'fre') {
    return <FrFlagIcon size={size} variant={variant} className={className} style={style} />;
  }
  if (c === 'es' || c.startsWith('es-') || c === 'spa') {
    return <EsFlagIcon size={size} variant={variant} className={className} style={style} />;
  }
  if (c === 'it' || c.startsWith('it-') || c === 'ita') {
    return <ItFlagIcon size={size} variant={variant} className={className} style={style} />;
  }
  if (c === 'ru' || c.startsWith('ru-') || c === 'rus') {
    return <RuFlagIcon size={size} variant={variant} className={className} style={style} />;
  }
  if (c === 'uk' || c.startsWith('uk-') || c === 'ukr' || c === 'ua') {
    return <UkFlagIcon size={size} variant={variant} className={className} style={style} />;
  }
  if (c === 'pt' || c.startsWith('pt-') || c === 'por' || c === 'br') {
    return <PtFlagIcon size={size} variant={variant} className={className} style={style} />;
  }
  if (c === 'cs' || c.startsWith('cs-') || c === 'ces' || c === 'cze') {
    return <CsFlagIcon size={size} variant={variant} className={className} style={style} />;
  }
  if (c === 'nl' || c.startsWith('nl-') || c === 'nld' || c === 'dut') {
    return <NlFlagIcon size={size} variant={variant} className={className} style={style} />;
  }
  if (c === 'tr' || c.startsWith('tr-') || c === 'tur') {
    return <TrFlagIcon size={size} variant={variant} className={className} style={style} />;
  }
  if (c === 'sv' || c.startsWith('sv-') || c === 'swe') {
    return <SvFlagIcon size={size} variant={variant} className={className} style={style} />;
  }
  if (c === 'ar' || c.startsWith('ar-') || c === 'ara' || c === 'sa') {
    return <ArFlagIcon size={size} variant={variant} className={className} style={style} />;
  }
  if (c === 'hi' || c.startsWith('hi-') || c === 'hin' || c === 'in') {
    return <HiFlagIcon size={size} variant={variant} className={className} style={style} />;
  }

  return <Globe size={size} className={className} style={style} />;
};

export const getLocaleFlagIcon = (
  code: string,
  size = 18,
  variant: 'circle' | 'squircle' | 'rectangle' = 'circle'
): React.ReactElement => {
  return <LocaleFlagIcon code={code} size={size} variant={variant} />;
};
