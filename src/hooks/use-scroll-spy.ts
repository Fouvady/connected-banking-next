'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigation } from '@/store/navigation';

// Section ID → nav page mapping for scroll spy on the home page
const SECTION_MAP: Record<string, string> = {
  'section-regions': 'regions',
  'section-events': 'events',
  'section-impact': 'impact',
  'section-speakers': 'speakers',
  'section-sponsors': 'sponsors',
  'section-gallery': 'gallery',
};

const SECTION_IDS = Object.keys(SECTION_MAP);

/**
 * On the home page, tracks scroll position and returns the
 * nav page name corresponding to the section currently in the
 * upper portion of the viewport.
 */
export function useScrollSpy() {
  const currentPage = useNavigation((s) => s.currentPage);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const rafRef = useRef<number>(0);

  const computeAndSet = useCallback(() => {
    const triggerLine = window.innerHeight * 0.3;
    let best: string | null = null;
    let bestDist = Infinity;

    for (const id of SECTION_IDS) {
      const el = document.getElementById(id);
      if (!el) continue;

      const rect = el.getBoundingClientRect();
      if (rect.top <= triggerLine) {
        const dist = triggerLine - rect.top;
        if (dist < bestDist) {
          bestDist = dist;
          best = SECTION_MAP[id] || null;
        }
      }
    }

    setActiveSection(best);
  }, []);

  const onScroll = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(computeAndSet);
  }, [computeAndSet]);

  useEffect(() => {
    if (currentPage !== 'home') return;

    // Schedule initial check via rAF (not synchronous in effect body)
    rafRef.current = requestAnimationFrame(computeAndSet);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [currentPage, computeAndSet, onScroll]);

  return currentPage === 'home' ? activeSection : null;
}