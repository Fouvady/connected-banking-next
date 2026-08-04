'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export type CBSLogoSize = 'sm' | 'md' | 'lg' | 'xl';

interface CBSLogoProps {
  size?: CBSLogoSize;
  className?: string;
  showText?: boolean;
  textOnly?: boolean;
  variant?: 'light' | 'dark';
  animated?: boolean;
}

const sizeMap: Record<CBSLogoSize, { mark: number; gap: string; text: string; sub: string }> = {
  sm:  { mark: 28, gap: 'gap-1.5', text: 'text-sm',   sub: 'text-[7px]' },
  md:  { mark: 36, gap: 'gap-2',   text: 'text-lg',   sub: 'text-[8px]' },
  lg:  { mark: 48, gap: 'gap-2.5', text: 'text-xl',   sub: 'text-[9px]' },
  xl:  { mark: 64, gap: 'gap-3',   text: 'text-2xl',  sub: 'text-[10px]' },
};

/**
 * Professional CBS Logo — Geometric interconnected nodes mark + wordmark
 *
 * The mark features three interconnected circuit nodes arranged in a
 * triangular topology, representing "Connected Banking." Each node
 * emits a subtle signal ring. The inner geometry uses clean lines and
 * precise 45° angles for a fintech-engineering aesthetic.
 */
export function CBSLogo({
  size = 'md',
  className,
  showText = true,
  textOnly = false,
  variant = 'light',
  animated = true,
}: CBSLogoProps) {
  const s = sizeMap[size];
  const isLight = variant === 'light';
  const strokeColor = isLight ? 'rgba(242, 245, 248, 0.9)' : 'rgba(26, 26, 26, 0.9)';
  const accentColor = '#6EE7FF';
  const accentColorDim = 'rgba(110, 231, 255, 0.3)';
  const fillColor = isLight ? 'rgba(242, 245, 248, 0.06)' : 'rgba(26, 26, 26, 0.06)';
  const textColor = isLight ? 'text-white' : 'text-[#1a1a1a]';
  const subColor = isLight ? 'text-white/50' : 'text-black/50';

  const LogoMark = () => (
    <svg
      width={s.mark}
      height={s.mark}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn(
        'shrink-0',
        animated && 'transition-transform duration-300 group-hover:scale-105'
      )}
      aria-label="CBS Logo"
    >
      {/* Background hex container */}
      <path
        d="M50 5 L90 27.5 L90 72.5 L50 95 L10 72.5 L10 27.5 Z"
        fill={fillColor}
        stroke={accentColorDim}
        strokeWidth="0.8"
      />

      {/* Inner hex (smaller, rotated 30°) for depth */}
      <path
        d="M50 18 L75 34 L75 66 L50 82 L25 66 L25 34 Z"
        fill="none"
        stroke={strokeColor}
        strokeWidth="0.5"
        opacity="0.15"
      />

      {/* Connection lines — 3 edges of the triangle */}
      <line x1="50" y1="30" x2="27" y2="65" stroke={accentColor} strokeWidth="1.2" opacity="0.6" />
      <line x1="50" y1="30" x2="73" y2="65" stroke={accentColor} strokeWidth="1.2" opacity="0.6" />
      <line x1="27" y1="65" x2="73" y2="65" stroke={accentColor} strokeWidth="1.2" opacity="0.4" />

      {/* Signal/data flow dots along edges */}
      <circle cx="38.5" cy="47.5" r="1.2" fill={accentColor} opacity="0.7">
        {animated && (
          <animate
            attributeName="opacity"
            values="0.3;1;0.3"
            dur="2.5s"
            repeatCount="indefinite"
          />
        )}
      </circle>
      <circle cx="61.5" cy="47.5" r="1.2" fill={accentColor} opacity="0.7">
        {animated && (
          <animate
            attributeName="opacity"
            values="0.3;1;0.3"
            dur="2.5s"
            begin="0.8s"
            repeatCount="indefinite"
          />
        )}
      </circle>
      <circle cx="50" cy="65" r="1.2" fill={accentColor} opacity="0.5">
        {animated && (
          <animate
            attributeName="opacity"
            values="0.3;0.8;0.3"
            dur="2.5s"
            begin="1.6s"
            repeatCount="indefinite"
          />
        )}
      </circle>

      {/* Node 1 — Top (C) */}
      <circle cx="50" cy="30" r="8" fill={fillColor} stroke={accentColor} strokeWidth="1.5" />
      <circle cx="50" cy="30" r="3.5" fill={accentColor} opacity="0.9">
        {animated && (
          <animate
            attributeName="r"
            values="3.5;4.2;3.5"
            dur="3s"
            repeatCount="indefinite"
          />
        )}
      </circle>
      {/* Signal ring */}
      <circle cx="50" cy="30" r="12" fill="none" stroke={accentColor} strokeWidth="0.5" opacity="0.3">
        {animated && (
          <animate
            attributeName="r"
            values="10;14;10"
            dur="3s"
            repeatCount="indefinite"
          />
        )}
        {animated && (
          <animate
            attributeName="opacity"
            values="0.4;0;0.4"
            dur="3s"
            repeatCount="indefinite"
          />
        )}
      </circle>

      {/* Node 2 — Bottom-left (B) */}
      <circle cx="27" cy="65" r="8" fill={fillColor} stroke={strokeColor} strokeWidth="1.2" />
      <circle cx="27" cy="65" r="3" fill={strokeColor} opacity="0.8" />

      {/* Node 3 — Bottom-right (S) */}
      <circle cx="73" cy="65" r="8" fill={fillColor} stroke={strokeColor} strokeWidth="1.2" />
      <circle cx="73" cy="65" r="3" fill={strokeColor} opacity="0.8" />

      {/* Corner accent ticks — precision marks */}
      <line x1="15" y1="22" x2="22" y2="15" stroke={accentColor} strokeWidth="0.6" opacity="0.3" />
      <line x1="85" y1="22" x2="78" y2="15" stroke={accentColor} strokeWidth="0.6" opacity="0.3" />
      <line x1="15" y1="78" x2="22" y2="85" stroke={accentColor} strokeWidth="0.6" opacity="0.3" />
      <line x1="85" y1="78" x2="78" y2="85" stroke={accentColor} strokeWidth="0.6" opacity="0.3" />
    </svg>
  );

  if (textOnly) {
    return (
      <div className={cn('flex flex-col items-start', className)}>
        <span
          className={cn(
            'font-bold tracking-[0.25em] nav-logo-typography transition-colors',
            textColor,
            s.text
          )}
        >
          CBS
        </span>
        {showText && (
          <span
            className={cn(
              'font-medium tracking-[0.3em] uppercase nav-logo-subtitle',
              subColor,
              s.sub
            )}
          >
            Connected Banking Summit
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={cn('flex items-center group cursor-pointer', s.gap, className)}>
      <LogoMark />
      {showText && (
        <div className="flex flex-col items-start">
          <span
            className={cn(
              'font-bold tracking-[0.2em] nav-logo-typography transition-colors group-hover:text-[#6EE7FF]',
              textColor,
              s.text
            )}
          >
            CBS
          </span>
          <span
            className={cn(
              'font-medium tracking-[0.25em] uppercase nav-logo-subtitle',
              subColor,
              s.sub
            )}
          >
            Connected Banking Summit
          </span>
        </div>
      )}
    </div>
  );
}
