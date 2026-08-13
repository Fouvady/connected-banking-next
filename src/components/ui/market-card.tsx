'use client';

import { memo, useMemo } from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';
import type { Region } from '@/types';

/* ═══════════════════════════════════════════════════════════════════
   MarketCard — Matte dark surface with per-destination accent.

   Design philosophy:
   - NO glassmorphism. NO glow. NO decorative light streaks.
   - Matte dark surface with subtle gradient and intelligent border.
   - Typography hierarchy: city (large) → country (accent) → description → date → stats
   - Per-destination color accent at very low intensity.
   - Traveling border light on hover (conic-gradient rotation).
   - Subtle background image texture reveals on hover (5-8% opacity).
   - "EXPLORE →" affordance with arrow slide.
   - Stats become more prominent on hover.
   ═══════════════════════════════════════════════════════════════════ */

// Per-destination accent colors — unique identity, very restrained
const REGION_ACCENTS: Record<string, string> = {
  egypt:        '#C4A97D', // warm sand
  kenya:        '#6B9E6B', // muted green
  ethiopia:     '#5B7B9A', // cool blue
  ghana:        '#B89B5A', // warm gold
  johannesburg: '#6B8BA4', // steel blue
  muscat:       '#B87333', // copper
  riyadh:       '#3A8B8B', // deep cyan
  turkey:       '#7B6B9A', // cool violet
};

const MONTHS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];

function formatDate(dateStr: string): { day: string; month: string; year: string } {
  const d = new Date(dateStr);
  return {
    day: String(d.getUTCDate()).padStart(2, '0'),
    month: MONTHS[d.getUTCMonth()],
    year: String(d.getUTCFullYear()),
  };
}

function formatDelegates(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return String(n);
}

interface MarketCardProps {
  region: Region;
  index: number;
  isHovered: boolean;
  isDimmed: boolean;
  onHoverStart: () => void;
  onHoverEnd: () => void;
  onClick: () => void;
}

function MarketCardInner({
  region,
  index,
  isHovered,
  isDimmed,
  onHoverStart,
  onHoverEnd,
  onClick,
}: MarketCardProps) {
  const accent = REGION_ACCENTS[region.slug] || '#6EE7FF';
  const eventDate = region.upcomingEvent ? formatDate(region.upcomingEvent.date) : null;

  // Parse accent to RGB for low-intensity backgrounds
  const accentRgb = useMemo(() => {
    const hex = accent.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    return { r, g, b };
  }, [accent]);

  return (
    <motion.div
      className={`relative cursor-pointer select-none ${isDimmed ? 'pointer-events-none' : ''}`}
      style={{
        borderRadius: '16px',
        flex: isHovered ? 2.6 : 1,
        opacity: isDimmed ? 0.35 : 1,
        transition: 'flex 0.55s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.4s ease',
        minWidth: 0,
      }}
      onHoverStart={onHoverStart}
      onHoverEnd={onHoverEnd}
      onClick={onClick}
      whileTap={{ scale: 0.985 }}
    >
      {/* ═══ MATTE DARK SURFACE ═══ */}
      <div
        className="relative w-full h-full overflow-hidden"
        style={{
          borderRadius: '16px',
          background: `linear-gradient(165deg, #0e1018 0%, #0a0c12 40%, #080a0f 100%)`,
          border: `1px solid rgba(255,255,255,${isHovered ? '0.10' : '0.05'})`,
          transition: 'border-color 0.4s ease',
        }}
      >
        {/* ═══ SUBTLE BACKGROUND IMAGE — reveals on hover ═══ */}
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url(${region.heroImage})`,
            opacity: isHovered ? 0.07 : 0,
            transition: 'opacity 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
            filter: 'saturate(0) brightness(0.6)',
          }}
        />

        {/* ═══ PER-DESTINATION ACCENT GLOW — very subtle, bottom-left ═══ */}
        <div
          className="absolute pointer-events-none"
          style={{
            bottom: '-20%',
            left: '-10%',
            width: '70%',
            height: '60%',
            background: `radial-gradient(ellipse at center, rgba(${accentRgb.r},${accentRgb.g},${accentRgb.b},${isHovered ? 0.06 : 0.02}) 0%, transparent 70%)`,
            transition: 'background 0.5s ease',
          }}
        />

        {/* ═══ TRAVELING BORDER LIGHT ═══ */}
        <div
          className="market-card-border-glow"
          style={{
            opacity: isHovered ? 1 : 0,
            borderRadius: '16px',
            ['--market-accent' as string]: accent,
          }}
        />

        {/* ═══ CONTENT ═══ */}
        <div
          className="relative z-10 flex flex-col justify-between h-full"
          style={{
            padding: isHovered ? '28px 26px 24px' : '22px 20px 20px',
            transition: 'padding 0.45s cubic-bezier(0.16, 1, 0.3, 1)',
            minHeight: 'clamp(180px, 28vw, 220px)',
          }}
        >
          {/* ── TOP: City + Date ── */}
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                {/* City — LARGE, confident */}
                <h3
                  className="font-bold tracking-tight leading-none truncate"
                  style={{
                    fontSize: isHovered ? '1.65rem' : '1.35rem',
                    color: 'rgba(255,255,255,0.95)',
                    transition: 'font-size 0.45s cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                >
                  {region.city.toUpperCase()}
                </h3>
                {/* Country — accent color, small, uppercase */}
                <p
                  className="font-medium uppercase mt-1 tracking-widest"
                  style={{
                    fontSize: '10px',
                    color: accent,
                    opacity: isHovered ? 0.85 : 0.55,
                    transition: 'opacity 0.4s ease',
                    letterSpacing: '0.14em',
                  }}
                >
                  {region.name}
                </p>
              </div>

              {/* Editorial date block — right-aligned */}
              {eventDate && (
                <div
                  className="text-right flex-shrink-0"
                  style={{
                    opacity: isHovered ? 1 : 0.45,
                    transition: 'opacity 0.4s ease',
                    transform: isHovered ? 'translateY(0)' : 'translateY(4px)',
                  }}
                >
                  <div className="leading-none" style={{ fontSize: '18px', fontWeight: 700, color: 'rgba(255,255,255,0.80)' }}>
                    {eventDate.day}
                  </div>
                  <div className="mt-0.5" style={{ fontSize: '8.5px', fontWeight: 600, color: accent, letterSpacing: '0.12em' }}>
                    {eventDate.month}
                  </div>
                  <div style={{ fontSize: '8px', color: 'rgba(255,255,255,0.35)', letterSpacing: '0.08em' }}>
                    {eventDate.year}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ── MIDDLE: Description — more visible on hover ── */}
          <div className="mt-4">
            <p
              className="leading-relaxed"
              style={{
                fontSize: '12.5px',
                color: `rgba(255,255,255,${isHovered ? 0.62 : 0.38})`,
                transition: 'color 0.4s ease',
                display: '-webkit-box',
                WebkitLineClamp: isHovered ? 3 : 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {region.tagline}
            </p>
          </div>

          {/* ── BOTTOM: Stats + Explore ── */}
          <div className="mt-5">
            {/* Divider line */}
            <div
              style={{
                height: '1px',
                background: `linear-gradient(90deg, rgba(${accentRgb.r},${accentRgb.g},${accentRgb.b},${isHovered ? 0.20 : 0.06}), transparent)`,
                transition: 'background 0.4s ease',
                marginBottom: '14px',
              }}
            />

            <div className="flex items-end justify-between">
              {/* Stats — tiny, editorial, more prominent on hover */}
              <div className="flex gap-5">
                <div>
                  <div
                    className="font-bold leading-none"
                    style={{
                      fontSize: isHovered ? '16px' : '13px',
                      color: `rgba(255,255,255,${isHovered ? 0.85 : 0.55})`,
                      fontVariantNumeric: 'tabular-nums',
                      transition: 'font-size 0.4s ease, color 0.4s ease',
                    }}
                  >
                    {String(region.pastEvents).padStart(2, '0')}
                  </div>
                  <div
                    className="mt-1 uppercase"
                    style={{
                      fontSize: '8px',
                      fontWeight: 500,
                      color: 'rgba(255,255,255,0.28)',
                      letterSpacing: '0.1em',
                    }}
                  >
                    {region.pastEvents === 1 ? 'Event' : 'Events'}
                  </div>
                </div>
                <div>
                  <div
                    className="font-bold leading-none"
                    style={{
                      fontSize: isHovered ? '16px' : '13px',
                      color: `rgba(255,255,255,${isHovered ? 0.85 : 0.55})`,
                      fontVariantNumeric: 'tabular-nums',
                      transition: 'font-size 0.4s ease, color 0.4s ease',
                    }}
                  >
                    {formatDelegates(region.totalDelegates)}
                  </div>
                  <div
                    className="mt-1 uppercase"
                    style={{
                      fontSize: '8px',
                      fontWeight: 500,
                      color: 'rgba(255,255,255,0.28)',
                      letterSpacing: '0.1em',
                    }}
                  >
                    Delegates
                  </div>
                </div>
              </div>

              {/* Explore arrow — slides in on hover */}
              <div
                className="flex-shrink-0 flex items-center gap-1.5"
                style={{
                  opacity: isHovered ? 1 : 0,
                  transform: isHovered ? 'translateX(0)' : 'translateX(-6px)',
                  transition: 'opacity 0.35s ease, transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                <span
                  className="uppercase font-medium"
                  style={{
                    fontSize: '9px',
                    letterSpacing: '0.12em',
                    color: accent,
                    opacity: 0.70,
                  }}
                >
                  Explore
                </span>
                <svg
                  width="14"
                  height="10"
                  viewBox="0 0 14 10"
                  fill="none"
                  style={{
                    transform: isHovered ? 'translateX(4px)' : 'translateX(0)',
                    transition: 'transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                >
                  <path
                    d="M1 5H12M12 5L8.5 1.5M12 5L8.5 8.5"
                    stroke={accent}
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.70"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export const MarketCard = memo(MarketCardInner);
export { REGION_ACCENTS };
