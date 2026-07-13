'use client';

import React, { useRef, useEffect } from 'react';

interface SponsorLogoProps {
  name: string;
  domain: string;
  tier?: string;
  /** When true, only shows the avatar/icon (no name text). Used in card headers. */
  compact?: boolean;
  /** Size of the avatar icon in pixels */
  size?: number;
}

// Tier-based accent colors for the fallback avatar circle
const TIER_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  gold:    { bg: 'rgba(245,158,11,0.12)',  border: 'rgba(245,158,11,0.35)',  text: '#F59E0B' },
  silver:  { bg: 'rgba(148,163,184,0.12)', border: 'rgba(148,163,184,0.30)', text: '#94A3B8' },
  bronze:  { bg: 'rgba(217,119,6,0.12)',  border: 'rgba(217,119,6,0.30)',   text: '#D97706' },
  partner: { bg: 'rgba(34,211,238,0.12)',  border: 'rgba(34,211,238,0.30)',  text: '#22D3EE' },
};

function getInitials(name: string): string {
  const parts = name.replace(/[^a-zA-Z0-9\s&]/g, '').split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export function SponsorLogo({ name, domain, tier = 'partner', compact = false, size = 40 }: SponsorLogoProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const fallbackRef = useRef<HTMLDivElement>(null);
  const logoUrl = `/api/sponsor-logo?domain=${encodeURIComponent(domain)}`;

  useEffect(() => {
    const img = imgRef.current;
    if (!img) return;

    function onLoaded() {
      // Directly show the image, hide the initials — no React re-render needed
      if (img.naturalWidth > 1) {
        img.style.opacity = '1';
        if (fallbackRef.current) {
          fallbackRef.current.style.opacity = '0';
        }
      }
    }

    img.addEventListener('load', onLoaded);
    // If already loaded (cache)
    if (img.complete && img.naturalWidth > 1) {
      onLoaded();
    }
    return () => img.removeEventListener('load', onLoaded);
  }, [logoUrl]);

  const colors = TIER_COLORS[tier] || TIER_COLORS.partner;
  const initials = getInitials(name);
  const fontSize = Math.max(10, Math.round(size * 0.38));
  const innerPad = 4;
  const innerSize = size - innerPad * 2;

  // ── The icon/avatar ──
  const avatar = (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: 10,
        background: 'rgba(255,255,255,0.06)',
        border: '1px solid rgba(255,255,255,0.10)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Initials fallback — visible until logo loads */}
      <div
        ref={fallbackRef}
        style={{
          position: 'absolute',
          inset: innerPad,
          borderRadius: 7,
          background: colors.bg,
          border: `1.5px solid ${colors.border}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'opacity 0.4s ease',
        }}
      >
        <span
          style={{
            fontSize,
            fontWeight: 800,
            color: colors.text,
            lineHeight: 1,
            letterSpacing: '0.02em',
          }}
        >
          {initials}
        </span>
      </div>

      {/* Real logo — starts hidden, fades in on load */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imgRef}
        src={logoUrl}
        alt={`${name} logo`}
        width={innerSize}
        height={innerSize}
        loading="lazy"
        decoding="async"
        style={{
          width: innerSize,
          height: innerSize,
          objectFit: 'contain',
          position: 'relative',
          zIndex: 1,
          opacity: 0,
          transition: 'opacity 0.4s ease',
        }}
      />
    </div>
  );

  // ── Compact mode: just the avatar ──
  if (compact) return avatar;

  // ── Full mode: avatar + company name ──
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '8px 6px',
        minWidth: 0,
      }}
    >
      {avatar}
      <span
        style={{
          fontSize: 14,
          fontWeight: 600,
          color: '#F1F5F9',
          whiteSpace: 'nowrap',
          letterSpacing: '0.01em',
          lineHeight: 1.3,
        }}
      >
        {name}
      </span>
    </div>
  );
}