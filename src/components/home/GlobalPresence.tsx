'use client';

import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import dynamic from 'next/dynamic';
import { MapPin } from 'lucide-react';
import { regions } from '@/lib/data';
import { useNavigation } from '@/store/navigation';
import { useScrollReveal } from '@/hooks/use-animations';
import { Sparkles } from '@/components/ui/sparkles';
import type { GlobeLocation } from '@/components/ui/earth-globe';

const EarthGlobe = dynamic(() => import('@/components/ui/earth-globe'), {
  ssr: false,
});

export default function GlobalPresence() {
  const navigate = useNavigation((s) => s.navigate);
  const { ref, isVisible } = useScrollReveal(0.1);
  const [hoveredRegion, setHoveredRegion] = useState<string | null>(null);

  const handleCardEnter = useCallback((slug: string) => {
    setHoveredRegion(slug);
  }, []);

  const handleCardLeave = useCallback(() => {
    setHoveredRegion(null);
  }, []);

  return (
    <section id="regions" className="relative w-full overflow-hidden" ref={ref}>
      {/* ── Globe Area (self-contained dark background) ── */}
      <div className="relative w-full bg-black">
        {/* Title overlay */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isVisible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8 }}
          className="relative z-20 pt-8 pb-2 text-center pointer-events-none"
        >
          <p className="text-xs uppercase tracking-[0.3em] text-white/40 mb-3">
            Where We Connect
          </p>
          <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extralight bg-linear-to-b from-white/90 to-blue-300/70 bg-clip-text text-transparent mb-4 leading-[1.1]">
            Global Presence
          </h2>
          <p className="text-white/50 text-base md:text-lg max-w-xl mx-auto px-4">
            Across 8 strategic markets spanning Africa and the Middle East
          </p>
        </motion.div>

        {/* Earth Globe */}
        <div className="relative z-10 w-full h-[400px] sm:h-[480px] md:h-[540px] lg:h-[600px]">
          <EarthGlobe
            highlightedRegion={hoveredRegion}
            onRegionHover={handleCardEnter}
            onRegionLeave={handleCardLeave}
            className="w-full h-full"
          />
        </div>
      </div>

      {/* ── Sparkles + Glow (contained, no bleed) ── */}
      <div
        className="
          relative h-40 sm:h-48 w-full overflow-hidden
          bg-[#08132b]
          mask-[radial-gradient(60%_80%_at_50%_0%,white,transparent)]
        "
      >
        {/* Blue glow */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 0%, rgba(50,115,255,0.3) 0%, transparent 65%)',
          }}
        />

        {/* Sparkles particles */}
        <Sparkles
          density={1000}
          color="#a0c4ff"
          minSize={0.3}
          maxSize={1.4}
          className="absolute inset-0"
        />

        {/* Curved horizon surface */}
        <div
          className="
            absolute -left-1/2 top-1/2
            aspect-[1/0.7] w-[200%]
            rounded-[10%]
            border-t border-[#163474]
            bg-[#08132b]
          "
        />

        {/* Bottom fade to page background */}
        <div className="absolute bottom-0 left-0 right-0 h-20 bg-gradient-to-t from-background to-transparent z-10 pointer-events-none" />
      </div>

      {/* ── Region Cards (bidirectional interaction with globe) ── */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 pt-12 pb-32">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          {regions.map((region, i) => {
            const isHighlighted = hoveredRegion === region.slug;
            return (
              <motion.div
                key={region.id}
                initial={{ opacity: 0, y: 30 }}
                animate={isVisible ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.6, delay: i * 0.07 }}
                whileHover={{ y: -8 }}
                onMouseEnter={() => handleCardEnter(region.slug)}
                onMouseLeave={handleCardLeave}
                onClick={() => navigate(region.slug)}
                className={`
                  group relative rounded-2xl p-6 md:p-8 cursor-pointer overflow-hidden
                  transition-all duration-500
                  ${
                    isHighlighted
                      ? 'glass-strong border-blue-400/30 shadow-[0_0_30px_rgba(59,130,246,0.15)]'
                      : 'glass hover:border-foreground/15'
                  }
                `}
              >
                {/* Hover / highlight glow */}
                <div
                  className={`
                    absolute inset-0 rounded-2xl transition-all duration-500
                    ${
                      isHighlighted
                        ? 'bg-gradient-to-br from-blue-500/10 to-transparent'
                        : 'bg-gradient-to-br from-blue-500/0 to-blue-500/0 group-hover:from-blue-500/5 group-hover:to-transparent'
                    }
                  `}
                />

                <div className="relative z-10">
                  <div className="flex items-center gap-2 mb-4">
                    <MapPin
                      className={`w-4 h-4 transition-colors duration-300 ${
                        isHighlighted
                          ? 'text-blue-400'
                          : 'text-blue-400/70 group-hover:text-blue-400'
                      }`}
                    />
                    <span className="text-xs uppercase tracking-widest text-muted-foreground">
                      {region.city}
                    </span>
                  </div>
                  <h3
                    className={`text-2xl md:text-3xl font-light text-foreground mb-3 transition-colors duration-300 ${
                      isHighlighted ? 'text-blue-200' : ''
                    }`}
                  >
                    {region.name}
                  </h3>
                  <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                    {region.tagline}
                  </p>
                  <div className="flex gap-4 text-xs text-muted-foreground">
                    <span>{region.pastEvents} Events</span>
                    <span>·</span>
                    <span>
                      {region.totalDelegates.toLocaleString()} Delegates
                    </span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}