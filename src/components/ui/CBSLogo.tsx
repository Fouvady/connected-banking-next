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
  sm:  { mark: 32, gap: 'gap-1.5', text: 'text-sm',   sub: 'text-[7px]' },
  md:  { mark: 40, gap: 'gap-2',   text: 'text-lg',   sub: 'text-[8px]' },
  lg:  { mark: 52, gap: 'gap-2.5', text: 'text-xl',   sub: 'text-[9px]' },
  xl:  { mark: 68, gap: 'gap-3',   text: 'text-2xl',  sub: 'text-[10px]' },
};

/**
 * Professional CB Logo — Faceted chrome-metal monogram.
 *
 * Deconstructed "CB" built from angular geometric segments
 * separated by 45° diagonal cuts, with liquid-chrome blue gradients
 * simulating 3D depth and specular highlights.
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
  const textColor = variant === 'light' ? 'text-white' : 'text-[#1a1a1a]';
  const subColor = variant === 'light' ? 'text-white/50' : 'text-black/50';

  const LogoMark = () => (
    <svg
      width={s.mark}
      height={s.mark}
      viewBox="0 0 200 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn(
        'shrink-0',
        animated && 'transition-transform duration-300 group-hover:scale-105'
      )}
      aria-label="CB Logo"
    >
      <defs>
        {/* Chrome gradient — top-right light source */}
        <linearGradient id="cb-chrome-1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#a8edff" />
          <stop offset="25%" stopColor="#3b82f6" />
          <stop offset="60%" stopColor="#1e3a8a" />
          <stop offset="100%" stopColor="#0c1a3a" />
        </linearGradient>

        {/* Highlight facet — bright specular */}
        <linearGradient id="cb-chrome-2" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#e0f7ff" />
          <stop offset="30%" stopColor="#6ee7ff" />
          <stop offset="70%" stopColor="#1d4ed8" />
          <stop offset="100%" stopColor="#1e3a8a" />
        </linearGradient>

        {/* Shadow facet — deep navy */}
        <linearGradient id="cb-chrome-3" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#020617" />
          <stop offset="40%" stopColor="#0f172a" />
          <stop offset="80%" stopColor="#1e40af" />
          <stop offset="100%" stopColor="#3b82f6" />
        </linearGradient>

        {/* Mid-tone facet */}
        <linearGradient id="cb-chrome-4" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="35%" stopColor="#2563eb" />
          <stop offset="70%" stopColor="#1e3a8a" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>

        {/* Accent facet — bright cyan edge */}
        <linearGradient id="cb-chrome-5" x1="0%" y1="0%" x2="100%" y2="50%">
          <stop offset="0%" stopColor="#6ee7ff" />
          <stop offset="50%" stopColor="#0ea5e9" />
          <stop offset="100%" stopColor="#1e3a8a" />
        </linearGradient>

        {/* Glow filter */}
        <filter id="cb-glow">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* ════════ LETTER C — Left side ════════ */}

      {/* C — Top facet (top-right diagonal cut) */}
      <path
        d="M 20 35
           L 85 35
           L 85 70
           L 100 85
           L 100 35
           L 110 25
           L 20 25 Z"
        fill="url(#cb-chrome-2)"
        filter="url(#cb-glow)"
      />

      {/* C — Middle facet (horizontal bar) */}
      <path
        d="M 20 90
           L 78 90
           L 93 105
           L 78 120
           L 20 120 Z"
        fill="url(#cb-chrome-1)"
      />

      {/* C — Bottom facet (bottom-right diagonal cut) */}
      <path
        d="M 20 145
           L 85 145
           L 85 165
           L 100 175
           L 100 145
           L 110 155
           L 110 175
           L 85 190
           L 20 190
           L 20 180
           L 85 180
           L 85 155
           L 20 155 Z"
        fill="url(#cb-chrome-3)"
      />

      {/* C — Left vertical bar */}
      <path
        d="M 20 25
           L 35 10
           L 35 175
           L 20 190 Z"
        fill="url(#cb-chrome-5)"
      />

      {/* ════════ LETTER B — Right side ════════ */}

      {/* B — Left vertical bar facet */}
      <path
        d="M 120 10
           L 135 10
           L 135 190
           L 120 190 Z"
        fill="url(#cb-chrome-5)"
      />

      {/* B — Top bowl, upper facet (diagonal cut) */}
      <path
        d="M 135 10
           L 175 10
           L 180 25
           L 180 70
           L 165 85
           L 150 120
           L 135 120
           L 150 85
           L 165 70
           L 165 25
           L 135 25 Z"
        fill="url(#cb-chrome-2)"
      />

      {/* B — Top bowl, lower facet (diagonal cut) */}
      <path
        d="M 135 120
           L 150 120
           L 150 85
           L 165 70
           L 180 75
           L 180 110
           L 175 125
           L 155 145
           L 135 145 Z"
        fill="url(#cb-chrome-1)"
      />

      {/* B — Bottom bowl, upper facet (diagonal cut) */}
      <path
        d="M 135 145
           L 155 145
           L 175 165
           L 180 170
           L 180 175
           L 165 190
           L 135 190 Z"
        fill="url(#cb-chrome-4)"
      />

      {/* B — Bottom bowl, lower accent facet */}
      <path
        d="M 155 145
           L 175 125
           L 180 130
           L 180 170
           L 175 165 Z"
        fill="url(#cb-chrome-3)"
      />

      {/* Specular highlight line on C — top edge */}
      <line x1="22" y1="26" x2="108" y2="26" stroke="rgba(110,231,255,0.6)" strokeWidth="0.8" />

      {/* Specular highlight line on B — top edge */}
      <line x1="122" y1="11" x2="176" y2="11" stroke="rgba(110,231,255,0.6)" strokeWidth="0.8" />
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
