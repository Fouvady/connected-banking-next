'use client';

import React, { Component, type ReactNode, useState, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import dynamic from 'next/dynamic';
import { regions } from '@/lib/data';
import { useNavigation } from '@/store/navigation';
import { useScrollReveal } from '@/hooks/use-animations';
import { MarketCard } from '@/components/ui/market-card';
import { useMarketInteraction } from '@/store/market-interaction';

// ── Error Boundary to isolate Globe crashes ──
class GlobeErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

const PremiumGlobe = dynamic(
  () => import('@/components/ui/premium-globe'),
  { ssr: false },
);

const CinematicStars = dynamic(
  () => import('@/components/ui/cinematic-stars'),
  { ssr: false },
);

// ── Animation variants — cinematic reveal sequence ──
const starsVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 3.0, delay: 0, ease: [0.16, 1, 0.3, 1] },
  },
};

const globeVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 3.0, delay: 0.5, ease: [0.16, 1, 0.3, 1] },
  },
};

const labelVariants = {
  hidden: { opacity: 0, y: 10, filter: 'blur(4px)' },
  visible: {
    opacity: 1, y: 0, filter: 'blur(0px)',
    transition: { duration: 1.0, ease: [0.16, 1, 0.3, 1], delay: 2.0 },
  },
};

const headingVariants = {
  hidden: { opacity: 0, y: 16, filter: 'blur(6px)' },
  visible: {
    opacity: 1, y: 0, filter: 'blur(0px)',
    transition: { duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 2.3 },
  },
};

const subtitleVariants = {
  hidden: { opacity: 0, y: 10, filter: 'blur(4px)' },
  visible: {
    opacity: 1, y: 0, filter: 'blur(0px)',
    transition: { duration: 1.0, ease: [0.16, 1, 0.3, 1], delay: 2.6 },
  },
};

// Market index section — wave entrance
const marketContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.035, delayChildren: 0.2 },
  },
};

const marketItemVariants = {
  hidden: { opacity: 0, y: 24, filter: 'blur(3px)' },
  visible: {
    opacity: 1, y: 0, filter: 'blur(0px)',
    transition: { duration: 0.65, ease: [0.16, 1, 0.3, 1] },
  },
};

const marketHeaderVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1, y: 0,
    transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.05 },
  },
};

// Split regions into 2 rows of 4 for the flex expansion layout
const ROW_1 = regions.slice(0, 4);
const ROW_2 = regions.slice(4, 8);

export default function GlobalPresence() {
  const navigate = useNavigation((s) => s.navigate);
  const { ref, isVisible } = useScrollReveal(0.05);
  const [localHover, setLocalHover] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Shared state for globe ↔ card interaction
  const { hoveredRegionIndex, hoverSource, setHoveredRegion } = useMarketInteraction();

  // The effective hover index: local hover (from this section) takes priority,
  // unless the globe is being hovered (then globe wins)
  const effectiveHover =
    hoverSource === 'globe' ? hoveredRegionIndex :
    localHover;

  const handleCardHoverStart = useCallback((index: number) => {
    setLocalHover(index);
    setHoveredRegion(index, 'card');
  }, [setHoveredRegion]);

  const handleCardHoverEnd = useCallback(() => {
    setLocalHover(null);
    setHoveredRegion(null, 'card');
  }, [setHoveredRegion]);

  const handleCardClick = useCallback((slug: string) => {
    navigate(slug);
  }, [navigate]);

  return (
    <section
      id="regions"
      className="relative w-full overflow-hidden"
      ref={ref}
    >
      {/* ══ GLOBE AREA ══ */}
      <div className="relative w-full bg-black">

        {/* LAYER 1: Cinematic starfield */}
        <motion.div
          initial="hidden"
          animate={isVisible ? 'visible' : 'hidden'}
          variants={starsVariants}
          className="absolute inset-0 z-0 overflow-hidden"
        >
          <CinematicStars />
        </motion.div>

        {/* LAYER 2: Faint deep-space atmosphere */}
        <motion.div
          initial="hidden"
          animate={isVisible ? 'visible' : 'hidden'}
          variants={starsVariants}
          className="absolute inset-0 z-[1] pointer-events-none"
          style={{
            background: 'radial-gradient(ellipse 80% 60% at 55% 45%, rgba(18, 45, 110, 0.022) 0%, transparent 70%)',
          }}
        />

        {/* HTML: Eyebrow */}
        <motion.div
          initial="hidden"
          animate={isVisible ? 'visible' : 'hidden'}
          variants={labelVariants}
          className="relative z-20 flex justify-center pt-12 sm:pt-16 md:pt-20 pointer-events-none"
        >
          <div
            className="px-5 py-3 rounded-full pointer-events-auto"
            style={{
              background: 'rgba(255,255,255,0.03)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              border: '0.5px solid rgba(255,255,255,0.04)',
            }}
          >
            <span className="section-label" style={{ letterSpacing: '0.28em' }}>Where We Connect</span>
          </div>
        </motion.div>

        {/* HTML: Heading */}
        <motion.div
          initial="hidden"
          animate={isVisible ? 'visible' : 'hidden'}
          variants={headingVariants}
          className="relative z-20 pt-6 sm:pt-8 pb-3 text-center pointer-events-none"
        >
          <h2
            className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl premium-section-heading"
            style={{
              fontWeight: 800,
              letterSpacing: '-0.05em',
              lineHeight: 0.95,
            }}
          >
            Global Presence
          </h2>
        </motion.div>

        {/* HTML: Subtitle */}
        <motion.div
          initial="hidden"
          animate={isVisible ? 'visible' : 'hidden'}
          variants={subtitleVariants}
          className="relative z-20 pb-4 text-center pointer-events-none"
        >
          <p className="subtitle-editorial max-w-[420px] mx-auto px-4" style={{ color: 'rgba(255, 255, 255, 0.78)' }}>
            Across 8 strategic markets spanning Africa and the Middle East
          </p>
        </motion.div>

        {/* R3F: Globe */}
        <motion.div
          initial="hidden"
          animate={isVisible ? 'visible' : 'hidden'}
          variants={globeVariants}
          className="relative z-10 w-full h-[650px] sm:h-[780px] md:h-[900px] lg:h-[1000px]"
        >
          <GlobeErrorBoundary>
            <PremiumGlobe className="absolute inset-0" autoRotateSpeed={1.0} />
          </GlobeErrorBoundary>
        </motion.div>

        {/* Clean buffer to black */}
        <div className="h-20 sm:h-24 bg-black" />
      </div>

      {/* ════════════════════════════════════════════════════════════
          MARKET INDEX — Interactive global index, not a card grid

          Design: matte dark surfaces, per-destination accents,
          hover expansion, globe bidirectional interaction,
          wave entrance, intelligent traveling border.
      ════════════════════════════════════════════════════════════ */}
      <div
        ref={containerRef}
        className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-12 sm:pt-16 pb-36"
        onMouseLeave={handleCardHoverEnd}
      >
        {/* Section header — editorial introduction */}
        <motion.div
          initial="hidden"
          animate={isVisible ? 'visible' : 'hidden'}
          variants={marketHeaderVariants}
          className="mb-10 sm:mb-14"
        >
          <div
            className="uppercase font-medium mb-3"
            style={{
              fontSize: '10px',
              letterSpacing: '0.25em',
              color: 'rgba(255,255,255,0.30)',
            }}
          >
            Where We Operate
          </div>
          <h2
            className="text-2xl sm:text-3xl lg:text-[2.1rem] font-bold leading-tight"
            style={{
              color: 'rgba(255,255,255,0.92)',
              letterSpacing: '-0.03em',
            }}
          >
            Eight markets.{' '}
            <span style={{ color: 'rgba(255,255,255,0.45)' }}>
              One connected network.
            </span>
          </h2>
        </motion.div>

        {/* Market rows — grid on mobile, flex expansion on desktop */}
        <motion.div
          initial="hidden"
          animate={isVisible ? 'visible' : 'hidden'}
          variants={marketContainerVariants}
          className="flex flex-col gap-3 lg:gap-4"
        >
          {/* Row 1: Egypt, Kenya, Ethiopia, Ghana */}
          <motion.div className="grid grid-cols-2 lg:flex gap-3 lg:gap-4 w-full" variants={marketItemVariants}>
            {ROW_1.map((region, i) => {
              const globalIndex = i;
              const isHovered = effectiveHover === globalIndex;
              const isDimmed = effectiveHover !== null && !isHovered;
              return (
                <div
                  key={region.id}
                  className="min-w-0"
                  style={{
                    flex: isHovered ? 2.6 : 1,
                    opacity: isDimmed ? 0.35 : 1,
                    transition: 'flex 0.55s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.4s ease',
                    pointerEvents: isDimmed ? 'none' : 'auto',
                  }}
                >
                  <MarketCard
                    region={region}
                    index={globalIndex}
                    isHovered={isHovered}
                    isDimmed={isDimmed}
                    onHoverStart={() => handleCardHoverStart(globalIndex)}
                    onHoverEnd={handleCardHoverEnd}
                    onClick={() => handleCardClick(region.slug)}
                  />
                </div>
              );
            })}
          </motion.div>

          {/* Row 2: South Africa, Oman, Saudi Arabia, Turkey */}
          <motion.div className="grid grid-cols-2 lg:flex gap-3 lg:gap-4 w-full" variants={marketItemVariants}>
            {ROW_2.map((region, i) => {
              const globalIndex = 4 + i;
              const isHovered = effectiveHover === globalIndex;
              const isDimmed = effectiveHover !== null && !isHovered;
              return (
                <div
                  key={region.id}
                  className="min-w-0"
                  style={{
                    flex: isHovered ? 2.6 : 1,
                    opacity: isDimmed ? 0.35 : 1,
                    transition: 'flex 0.55s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.4s ease',
                    pointerEvents: isDimmed ? 'none' : 'auto',
                  }}
                >
                  <MarketCard
                    region={region}
                    index={globalIndex}
                    isHovered={isHovered}
                    isDimmed={isDimmed}
                    onHoverStart={() => handleCardHoverStart(globalIndex)}
                    onHoverEnd={handleCardHoverEnd}
                    onClick={() => handleCardClick(region.slug)}
                  />
                </div>
              );
            })}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
