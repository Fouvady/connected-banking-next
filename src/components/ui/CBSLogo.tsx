'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export type CBSLogoSize = 'sm' | 'md' | 'lg' | 'xl' | 'hero';

interface CBSLogoProps {
  size?: CBSLogoSize;
  className?: string;
  showText?: boolean;
  textOnly?: boolean;
  variant?: 'light' | 'dark';
}

const sizeMap: Record<CBSLogoSize, { mark: number; markH: number; gap: string; text: string; sub: string }> = {
  sm:   { mark: 40,  markH: 32, gap: 'gap-1.5', text: 'text-sm',   sub: 'text-[7px]' },
  md:   { mark: 54,  markH: 42, gap: 'gap-2',   text: 'text-lg',   sub: 'text-[8px]' },
  lg:   { mark: 70,  markH: 54, gap: 'gap-2.5', text: 'text-xl',   sub: 'text-[9px]' },
  xl:   { mark: 90,  markH: 70, gap: 'gap-3',   text: 'text-2xl',  sub: 'text-[10px]' },
  hero: { mark: 220, markH: 170, gap: 'gap-4',   text: 'text-4xl',  sub: 'text-xs' },
};

const FX = `
@keyframes cb-glow-pulse{0%,100%{opacity:.35}50%{opacity:.85}}
@keyframes cb-outer-glow{0%,100%{box-shadow:0 0 8px 2px rgba(33,150,243,0.4),0 0 20px 4px rgba(33,150,243,0.15)}50%{box-shadow:0 0 14px 4px rgba(33,150,243,0.6),0 0 35px 8px rgba(33,150,243,0.25),0 0 60px 12px rgba(0,180,255,0.1)}}
@keyframes cb-shimmer{0%{transform:translateX(-350%)}100%{transform:translateX(450%)}}
@keyframes cb-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}
.cb-wrap{animation:cb-float 5s ease-in-out infinite}
.cb-glow-anim{animation:cb-glow-pulse 2.5s ease-in-out infinite}
.cb-outer-glow{animation:cb-outer-glow 2.5s ease-in-out infinite;border-radius:6px}
.cb-shim{animation:cb-shimmer 3.5s ease-in-out infinite 1.5s}
`;

export function CBSLogo({
  size = 'md',
  className,
  showText = true,
  textOnly = false,
  variant = 'light',
}: CBSLogoProps) {
  const s = sizeMap[size];
  const textColor = variant === 'light' ? 'text-white' : 'text-[#1a1a1a]';
  const subColor = variant === 'light' ? 'text-white/50' : 'text-black/50';

  if (textOnly) {
    return (
      <div className={cn('flex flex-col items-start', className)}>
        <span className={cn('font-bold tracking-[0.25em] nav-logo-typography', textColor, s.text)}>CBS</span>
        {showText && <span className={cn('font-medium tracking-[0.3em] uppercase nav-logo-subtitle', subColor, s.sub)}>Connected Banking Summit</span>}
      </div>
    );
  }

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: FX }} />
      <div className={cn('flex items-center group cursor-pointer', s.gap, className)}>
        <div className="cb-wrap cb-outer-glow relative shrink-0" style={{ width: s.mark, height: s.markH }}>
          <svg
            width={s.mark}
            height={s.markH}
            viewBox="0 0 600 420"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-label="CB Logo"
          >
            <defs>
              {/* Chrome front face gradient — top-left to bottom-right light */}
              <linearGradient id="gf" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#e0f7ff" />
                <stop offset="10%" stopColor="#80d8ff" />
                <stop offset="30%" stopColor="#2196f3" />
                <stop offset="60%" stopColor="#0d47a1" />
                <stop offset="100%" stopColor="#04101e" />
              </linearGradient>

              {/* Top bevel — bright catch light */}
              <linearGradient id="gb" x1="0" y1="1" x2="0.5" y2="0">
                <stop offset="0%" stopColor="#5cb8ff" />
                <stop offset="100%" stopColor="#ffffff" />
              </linearGradient>

              {/* Right side — medium */}
              <linearGradient id="gs" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#1565c0" />
                <stop offset="100%" stopColor="#04101e" />
              </linearGradient>

              {/* Bottom side — darkest */}
              <linearGradient id="gd" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0a2a52" />
                <stop offset="100%" stopColor="#020810" />
              </linearGradient>

              {/* Shimmer gradient */}
              <linearGradient id="gm" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="transparent" />
                <stop offset="42%" stopColor="rgba(255,255,255,0.95)" />
                <stop offset="58%" stopColor="rgba(255,255,255,0.95)" />
                <stop offset="100%" stopColor="transparent" />
              </linearGradient>

              {/* Glow bloom filter */}
              <filter id="glow" x="-60%" y="-60%" width="220%" height="220%">
                <feGaussianBlur stdDeviation="8" result="b" />
                <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>

              {/* Outer neon glow filter */}
              <filter id="neon" x="-100%" y="-100%" width="300%" height="300%">
                <feGaussianBlur stdDeviation="20" result="b" />
                <feMerge><feMergeNode in="b" /></feMerge>
              </filter>

              <clipPath id="cl"><rect x="30" y="30" width="540" height="370" /></clipPath>
            </defs>

            {/* ═════ NEON GLOW LAYER ═════ */}
            <g className="cb-glow-anim" filter="url(#neon)" opacity="0.6">
              <path d="M 60 50 L 220 50 L 220 165 L 155 165 L 155 225 L 220 225 L 220 260 L 155 260 L 155 370 L 60 370 Z" fill="#1e88e5" />
              <path d="M 310 50 L 470 50 L 470 140 L 530 140 L 530 250 L 470 250 L 505 295 L 505 345 L 470 345 L 470 370 L 310 370 Z" fill="#1e88e5" />
            </g>

            {/* ═════ EXTRUSION SHADOWS (offset 24,20) ═════ */}
            <g opacity="0.5">
              <path d="M 60 50 L 220 50 L 220 165 L 155 165 L 155 225 L 220 225 L 220 260 L 155 260 L 155 370 L 60 370 Z" fill="#020810" transform="translate(24,20)" />
              <path d="M 310 50 L 470 50 L 470 140 L 530 140 L 530 250 L 470 250 L 505 295 L 505 345 L 470 345 L 470 370 L 310 370 Z" fill="#020810" transform="translate(24,20)" />
            </g>

            {/* ═════ RIGHT SIDE FACES ═════ */}
            <g>
              {/* C right sides */}
              <polygon points="220,50 244,74 244,189 220,165" fill="url(#gs)" />
              <polygon points="220,225 244,249 244,284 220,260" fill="url(#gs)" />
              <polygon points="220,370 244,346 244,394 220,370" fill="url(#gs)" />
              {/* B right sides */}
              <polygon points="530,140 554,164 554,274 530,250" fill="url(#gs)" />
              <polygon points="505,345 529,369 529,394 505,370" fill="url(#gs)" />
              <polygon points="470,370 494,346 494,394 470,370" fill="url(#gs)" />
            </g>

            {/* ═════ BOTTOM SIDE FACES ═════ */}
            <g>
              {/* C bottoms */}
              <polygon points="60,165 155,165 179,189 84,189" fill="url(#gd)" />
              <polygon points="60,260 155,260 179,284 84,284" fill="url(#gd)" />
              <polygon points="60,370 155,370 179,394 84,394" fill="url(#gd)" />
              {/* B bottoms */}
              <polygon points="470,50 470,140 494,164 494,74" fill="url(#gd)" />
              <polygon points="470,140 530,140 554,164 494,164" fill="url(#gd)" />
              <polygon points="470,250 505,250 529,274 494,274" fill="url(#gd)" />
              <polygon points="505,295 530,250 554,274 529,319" fill="url(#gd)" />
              <polygon points="505,345 529,369 529,394 505,370" fill="url(#gd)" />
              <polygon points="470,345 505,345 529,369 494,369" fill="url(#gd)" />
            </g>

            {/* ═════ FRONT FACES — CHROME GRADIENT ═════ */}
            <g filter="url(#glow)">
              <path d="M 60 50 L 220 50 L 220 165 L 155 165 L 155 225 L 220 225 L 220 260 L 155 260 L 155 370 L 60 370 Z" fill="url(#gf)" />
              <path d="M 310 50 L 470 50 L 470 140 L 530 140 L 530 250 L 470 250 L 505 295 L 505 345 L 470 345 L 470 370 L 310 370 Z" fill="url(#gf)" />
            </g>

            {/* ═════ TOP BEVEL HIGHLIGHTS ═════ */}
            <g opacity="0.85">
              {/* C top */}
              <polygon points="60,50 220,50 220,68 70,68" fill="url(#gb)" opacity="0.55" />
              <polygon points="60,50 75,35 235,35 220,50" fill="rgba(255,255,255,0.3)" />
              {/* C left stem */}
              <polygon points="60,50 75,35 75,385 60,370" fill="rgba(180,225,255,0.2)" />
              {/* C bar bevels */}
              <polygon points="155,165 220,165 220,178 163,178" fill="rgba(200,235,255,0.35)" />
              <polygon points="155,260 220,260 220,273 163,273" fill="rgba(200,235,255,0.3)" />
              <polygon points="155,370 220,370 220,383 163,383" fill="rgba(200,235,255,0.25)" />

              {/* B top */}
              <polygon points="310,50 470,50 470,68 318,68" fill="url(#gb)" opacity="0.55" />
              <polygon points="310,50 325,35 485,35 470,50" fill="rgba(255,255,255,0.3)" />
              {/* B left stem */}
              <polygon points="310,50 325,35 325,385 310,370" fill="rgba(180,225,255,0.2)" />
              {/* B bowl bevels */}
              <polygon points="470,50 470,140 483,140 483,63" fill="rgba(200,235,255,0.35)" />
              <polygon points="470,140 530,140 543,153 483,153" fill="rgba(200,235,255,0.3)" />
              <polygon points="505,295 530,250 543,263 518,308" fill="rgba(200,235,255,0.2)" />
            </g>

            {/* ═════ SHIMMER SWEEP ═════ */}
            <g clipPath="url(#cl)">
              <rect className="cb-shim" x="-200" y="30" width="130" height="370" fill="url(#gm)" opacity="0.14" />
            </g>

            {/* ═════ SPECULAR HOTSPOTS ═════ */}
            <circle cx="78" cy="58" r="3.5" fill="white" opacity="0.75" />
            <circle cx="328" cy="58" r="3.5" fill="white" opacity="0.75" />
            <circle cx="228" cy="58" r="2" fill="white" opacity="0.4" />

            {/* ═════ NEON RIM OUTLINE ═════ */}
            <g className="cb-glow-anim" fill="none" stroke="#00d4ff" strokeWidth="1.2" opacity="0.5">
              <path d="M 60 50 L 220 50 L 220 165 L 155 165 L 155 225 L 220 225 L 220 260 L 155 260 L 155 370 L 60 370 Z" />
              <path d="M 310 50 L 470 50 L 470 140 L 530 140 L 530 250 L 470 250 L 505 295 L 505 345 L 470 345 L 470 370 L 310 370 Z" />
            </g>
          </svg>
        </div>

        {showText && (
          <div className="flex flex-col items-start">
            <span className={cn('font-bold tracking-[0.2em] nav-logo-typography transition-colors group-hover:text-[#6EE7FF]', textColor, s.text)}>CBS</span>
            <span className={cn('font-medium tracking-[0.25em] uppercase nav-logo-subtitle', subColor, s.sub)}>Connected Banking Summit</span>
          </div>
        )}
      </div>
    </>
  );
}
