import React from 'react';
import { LocaleFlagIcon } from '../components/FlagIcons.tsx';

export const getLocaleFlagIcon = (
  code: string,
  size = 18,
  variant: 'circle' | 'squircle' | 'rectangle' = 'circle'
): React.ReactElement => {
  return <LocaleFlagIcon code={code} size={size} variant={variant} />;
};
