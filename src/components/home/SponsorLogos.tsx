'use client';

import React, { useState, useEffect, useRef } from 'react';

interface SponsorLogoProps {
  name: string;
  domain: string;
  tier?: string;
  /** When true, only shows the avatar/icon (no name text). Used in card headers. */
  compact?: boolean;
  /** Size of the avatar icon in pixels */
  size?: number;
}

// Background logo fetch — never blocks the name from showing
const LOGO_SOURCES = [
  (d: string) => `https://logo.clearbit.com/${d}`,
  (d: string) => `https://cdn.brandfetch.io/${d}/w/400/h/400/icon`,
  (d: string) => `https://t1.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://${d}&size=128`,
];

const TIMEOUT_MS = 4000;

// Tier-based accent colors for the avatar circle
const TIER_COLORS: Record<string, string> = {
  gold: '#F59E0B',
  silver: '#94A3B8',
  bronze: '#D97706',
  partner: '#22D3EE',
};

function getInitials(name: string): string {
  const parts = name.replace(/[^a-zA-Z0-9\s&]/g, '').split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export function SponsorLogo({ name, domain, tier = 'partner', compact = false, size = 32 }: SponsorLogoProps) {
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const timedOut = useRef(false);

  // Try to load a real logo in the background — non-blocking
  useEffect(() => {
    timedOut.current = false;
    let idx = 0;
    let img: HTMLImageElement | null = null;
    let timer: ReturnType<typeof setTimeout>;

    function tryNext() {
      if (timedOut.current || idx >= LOGO_SOURCES.length) return;
      img = new Image();
      img.onload = () => {
        if (!timedOut.current) setLogoUrl(LOGO_SOURCES[idx](domain));
      };
      img.onerror = () => {
        idx++;
        tryNext();
      };
      img.src = LOGO_SOURCES[idx](domain);
    }

    tryNext();
    timer = setTimeout(() => {
      timedOut.current = true;
    }, TIMEOUT_MS);

    return () => {
      timedOut.current = true;
      clearTimeout(timer);
      if (img) {
        img.onload = null;
        img.onerror = null;
      }
    };
  }, [domain]);

  const accentColor = TIER_COLORS[tier] || TIER_COLORS.partner;
  const initials = getInitials(name);
  const fontSize = Math.max(9, Math.round(size * 0.375));

  // ── Compact mode: just the avatar/icon, no name text ──
  if (compact) {
    return (
      <>
        {logoUrl ? (
          <img
            src={logoUrl}
            alt={`${name} logo`}
            width={size}
            height={size}
            style={{
              width: size,
              height: size,
              objectFit: 'contain',
              filter: 'brightness(0) invert(1) opacity(0.85)',
            }}
          />
        ) : (
          <div
            style={{
              width: size,
              height: size,
              borderRadius: 8,
              background: `${accentColor}18`,
              border: `1px solid ${accentColor}40`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <span
              style={{
                fontSize,
                fontWeight: 700,
                color: accentColor,
                lineHeight: 1,
                letterSpacing: '0.02em',
              }}
            >
              {initials}
            </span>
          </div>
        )}
      </>
    );
  }

  // ── Full mode: avatar + company name ──
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        padding: '6px 4px',
        minWidth: 0,
      }}
    >
      {/* Logo or Initials Avatar */}
      {logoUrl ? (
        <img
          src={logoUrl}
          alt={`${name} logo`}
          width={size}
          height={size}
          style={{
            width: size,
            height: size,
            objectFit: 'contain',
            flexShrink: 0,
            filter: 'brightness(0) invert(1) opacity(0.85)',
          }}
        />
      ) : (
        <div
          style={{
            width: size,
            height: size,
            borderRadius: 8,
            background: `${accentColor}18`,
            border: `1px solid ${accentColor}40`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <span
            style={{
              fontSize,
              fontWeight: 700,
              color: accentColor,
              lineHeight: 1,
              letterSpacing: '0.02em',
            }}
          >
            {initials}
          </span>
        </div>
      )}

      {/* Company Name — ALWAYS VISIBLE */}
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