'use client';

import React, { useState, useEffect, useRef } from 'react';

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

const TIMEOUT_MS = 5000;

export function SponsorLogo({ name, domain, height = 28 }: SponsorLogoProps) {
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const timedOut = useRef(false);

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
    timer = setTimeout(() => { timedOut.current = true; }, TIMEOUT_MS);
    return () => {
      timedOut.current = true;
      clearTimeout(timer);
      if (img) { img.onload = null; img.onerror = null; }
    };
  }, [domain]);

  return (
    <div style={{ position: 'relative', height, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
      {logoUrl && (
        <img
          src={logoUrl}
          alt={`${name} logo`}
          height={height}
          style={{
            height,
            width: 'auto',
            maxWidth: 100,
            objectFit: 'contain',
            filter: 'brightness(0) invert(1) opacity(0.9)',
          }}
        />
      )}
      <span
        style={{
          fontSize: 12,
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