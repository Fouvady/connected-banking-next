'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export type CBSLogoSize = 'sm' | 'md' | 'lg' | 'xl' | 'hero';

interface CBSLogoProps {
  size?: CBSLogoSize;
  className?: string;
  showText?: boolean;
  variant?: 'light' | 'dark';
}

const sizeMap: Record<CBSLogoSize, { text: string; sub: string }> = {
  sm:   { text: 'text-sm',   sub: 'text-[7px]' },
  md:   { text: 'text-lg',   sub: 'text-[8px]' },
  lg:   { text: 'text-xl',   sub: 'text-[9px]' },
  xl:   { text: 'text-2xl',  sub: 'text-[10px]' },
  hero: { text: 'text-4xl',  sub: 'text-xs' },
};

export function CBSLogo({
  size = 'md',
  className,
  showText = true,
  variant = 'light',
}: CBSLogoProps) {
  const s = sizeMap[size];
  const textColor = variant === 'light' ? 'text-white' : 'text-[#1a1a1a]';
  const subColor = variant === 'light' ? 'text-white/50' : 'text-black/50';

  return (
    <div className={cn('flex flex-col items-start', className)}>
      <span className={cn('font-bold tracking-[0.25em] nav-logo-typography', textColor, s.text)}>CBS</span>
      {showText && <span className={cn('font-medium tracking-[0.3em] uppercase nav-logo-subtitle', subColor, s.sub)}>Connected Banking Summit</span>}
    </div>
  );
}
