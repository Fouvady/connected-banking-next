'use client';

import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';

interface SponsorLogoProps {
  name: string;
  domain: string;
  height?: number;
}

const LOGO_SOURCES = [
  (d: string) => `https://logo.clearbit.com/${d}`,
  (d: string) => `https://cdn.brandfetch.io/${d}/w/400/h/400/icon`,
  (d: string) => `https://t1.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://${d}&size=128`,
];

// 5-second timeout — if no logo loads by then, stop trying
const TIMEOUT_MS = 5000;

export function SponsorLogo({ name, domain, height = 28 }: SponsorLogoProps) {
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const timedOut = useRef(false);

  useEffect(() => {
    timedOut.current = false;
    let currentIndex = 0;
    let img: HTMLImageElement | null = null;
    let timer: ReturnType<typeof setTimeout>;

    function tryNext() {
      if (timedOut.current || currentIndex >= LOGO_SOURCES.length) return;

      img = new Image();
      img.onload = () => {
        if (!timedOut.current) {
          setLogoUrl(LOGO_SOURCES[currentIndex](domain));
        }
      };
      img.onerror = () => {
        currentIndex++;
        tryNext();
      };
      img.src = LOGO_SOURCES[currentIndex](domain);
    }

    tryNext();

    timer = setTimeout(() => {
      timedOut.current = true;
    }, TIMEOUT_MS);

    return () => {
      timedOut.current = true;
      clearTimeout(timer);
      if (img) img.onload = null;
    };
  }, [domain]);

  // Always show company name. Logo overlays on top if it loads.
  return (
    <div
      style={{
        position: 'relative',
        height,
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
      }}
    >
      {logoUrl && (
        <img
          src={logoUrl}
          alt={`${name} logo`}
          height={height}
          style={{
            height,
            width: 'auto',
            maxWidth: '100px',
            objectFit: 'contain',
            filter: 'brightness(0) invert(1) opacity(0.9)',
          }}
        />
      )}
      <span
        style={{
          fontSize: '12px',
          fontWeight: 600,
          color: 'rgba(255,255,255,0.8)',
          whiteSpace: 'nowrap',
          letterSpacing: '0.02em',
          lineHeight: 1.2,
          opacity: logoUrl ? 0 : 1,
          transition: 'opacity 0.4s ease',
        }}
      >
        {name}
      </span>
    </div>
  );
}