'use client';

import { useRef, useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';

const PremiumGlobe = dynamic(
  () => import('@/components/global-presence/PremiumGlobe'),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex items-center justify-center">
        <div className="w-72 h-72 sm:w-80 sm:h-80 rounded-full bg-gradient-to-br from-[#06B6D4]/10 via-[#00daff]/5 to-transparent blur-3xl animate-pulse" />
      </div>
    ),
  },
);

export default function RealisticGlobe() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [isInView, setIsInView] = useState(false);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsInView(entry.isIntersecting),
      { rootMargin: '200px 0px', threshold: 0.05 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (!isInView) {
    return (
      <div ref={wrapperRef} className="w-full h-full flex items-center justify-center">
        <div className="w-72 h-72 sm:w-80 sm:h-80 rounded-full bg-gradient-to-br from-[#06B6D4]/10 via-[#00daff]/5 to-transparent blur-3xl" />
      </div>
    );
  }

  return (
    <div ref={wrapperRef} className="w-full h-full">
      <PremiumGlobe />
    </div>
  );
}