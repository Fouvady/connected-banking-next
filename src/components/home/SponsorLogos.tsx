'use client';

import React, { useState, useCallback, useMemo } from 'react';

interface SponsorLogoProps {
  name: string;
  domain: string;
  height?: number;
}

/**
 * Builds an ordered list of logo URLs to try for a given domain.
 * Each source is a different logo CDN — the component cascades through them.
 */
function getLogoSources(domain: string): string[] {
  return [
    `https://logo.clearbit.com/${domain}`,
    `https://cdn.brandfetch.io/${domain}/w/400/h/400/icon`,
    `https://t1.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://${domain}&size=128`,
    `https://favicon.im/${domain}?larger=true`,
  ];
}

export function SponsorLogo({ name, domain, height = 28 }: SponsorLogoProps) {
  const sources = useMemo(() => getLogoSources(domain), [domain]);
  const [srcIndex, setSrcIndex] = useState(0);
  const [failed, setFailed] = useState(false);

  const handleError = useCallback(() => {
    const next = srcIndex + 1;
    if (next < sources.length) {
      setSrcIndex(next);
    } else {
      setFailed(true);
    }
  }, [srcIndex, sources]);

  if (failed) {
    return (
      <span
        style={{
          fontSize: '13px',
          fontWeight: 600,
          color: 'rgba(255,255,255,0.7)',
          whiteSpace: 'nowrap',
          letterSpacing: '0.02em',
          height,
          display: 'flex',
          alignItems: 'center',
        }}
      >
        {name}
      </span>
    );
  }

  return (
    <img
      src={sources[srcIndex]}
      alt={`${name} logo`}
      height={height}
      style={{
        height,
        width: 'auto',
        maxWidth: '120px',
        objectFit: 'contain',
        filter: 'brightness(0) invert(1) opacity(0.85)',
        transition: 'filter 0.5s ease, opacity 0.3s ease',
      }}
      onError={handleError}
      loading="lazy"
      decoding="async"
    />
  );
}