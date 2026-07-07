'use client';

import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import dynamic from 'next/dynamic';
import { MapPin } from 'lucide-react';
import { regions } from '@/lib/data';
import { useNavigation } from '@/store/navigation';
import { useScrollReveal } from '@/hooks/use-animations';

const EarthGlobe = dynamic(() => import('@/components/ui/earth-globe'), {
  ssr: false,
});

export default function GlobalPresence() {
  const navigate = useNavigation((s) => s.navigate);
  const { ref, isVisible } = useScrollReveal(0.05);
  const [hoveredRegion, setHoveredRegion] = useState<string | null>(null);

  const handleCardEnter = useCallback((slug: string) => {
    setHoveredRegion(slug);
  }, []);

  const handleCardLeave = useCallback(() => {
    setHoveredRegion(null);
  }, []);

  return (
    <section id="regions" className="relative w-full overflow-hidden" ref={ref}>
      {/* ── Globe Area ── */}
      <div className="relative w-full bg-black">
        {/* Title */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={isVisible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 1, ease: [0.25, 0.1, 0.25, 1] }}
          className="relative z-20 pt-10 sm:pt-12 pb-2 text-center pointer-events-none"
        >
          <motion.p
            initial={{ opacity: 0 }}
            animate={isVisible ? { opacity: 1 } : {}}
            transition={{ duration: 0.8, delay: 0.15 }}
            className="text-[10px] sm:text-xs uppercase tracking-[0.35em] text-blue-400/35 mb-3 font-medium"
          >
            Where We Connect
          </motion.p>
          <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extralight bg-linear-to-b from-white/90 via-white/80 to-blue-300/60 bg-clip-text text-transparent mb-4 leading-[1.1]">
            Global Presence
          </h2>
          <motion.p
            initial={{ opacity: 0 }}
            animate={isVisible ? { opacity: 1 } : {}}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="text-white/40 text-sm sm:text-base md:text-lg max-w-lg mx-auto px-4"
          >
            Across 8 strategic markets spanning Africa and the Middle East
          </motion.p>
        </motion.div>

        {/* Nebula overlay (contained within globe area, no bleed to cards) */}
        <div
          className="absolute inset-0 pointer-events-none z-0"
          style={{
            background: [
              'radial-gradient(ellipse 55% 45% at 30% 40%, rgba(12,38,90,0.22) 0%, transparent 65%)',
              'radial-gradient(ellipse 45% 55% at 70% 55%, rgba(8,28,72,0.15) 0%, transparent 60%)',
              'radial-gradient(ellipse 35% 35% at 45% 75%, rgba(15,30,80,0.10) 0%, transparent 55%)',
            ].join(', '),
          }}
        />

        {/* Earth Globe — increased height for generous whitespace */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={isVisible ? { opacity: 1, scale: 1 } : {}}
          transition={{ duration: 1.4, delay: 0.35, ease: [0.25, 0.1, 0.25, 1] }}
          className="relative z-10 w-full h-[440px] sm:h-[540px] md:h-[620px] lg:h-[700px]"
        >
          <EarthGlobe
            highlightedRegion={hoveredRegion}
            onRegionHover={handleCardEnter}
            onRegionLeave={handleCardLeave}
            className="w-full h-full"
          />
          {/* Bottom gradient mask — only covers immediate glow */}
          <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-black via-black/40 to-transparent z-10 pointer-events-none" />
        </motion.div>

        {/* Clean buffer — zero glow bleed onto cards */}
        <div className="h-24 sm:h-28 bg-black" />
      </div>

      {/* ── Region Cards ── */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-32">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
          {regions.map((region, i) => {
            const isHighlighted = hoveredRegion === region.slug;
            return (
              <motion.div
                key={region.id}
                initial={{ opacity: 0, y: 28 }}
                animate={isVisible ? { opacity: 1, y: 0 } : {}}
                transition={{
                  duration: 0.7,
                  delay: 1.8 + i * 0.08,
                  ease: [0.25, 0.1, 0.25, 1],
                }}
                whileHover={{ y: -6, transition: { duration: 0.25 } }}
                onMouseEnter={() => handleCardEnter(region.slug)}
                onMouseLeave={handleCardLeave}
                onClick={() => navigate(region.slug)}
                className={`
                  group relative rounded-2xl p-5 sm:p-6 md:p-7 cursor-pointer overflow-hidden
                  transition-all duration-500
                  ${
                    isHighlighted
                      ? 'glow-border glass-strong border-cyan-400/30 shadow-[0_0_30px_rgba(6,182,212,0.2)]'
                      : 'glow-border glass hover:border-foreground/12'
                  }
                `}
              >
                {/* Highlight glow */}
                <div
                  className={`
                    absolute inset-0 rounded-2xl transition-all duration-500
                    ${
                      isHighlighted
                        ? 'bg-gradient-to-br from-blue-500/10 to-transparent'
                        : 'bg-gradient-to-br from-blue-500/0 to-blue-500/0 group-hover:from-blue-500/4 group-hover:to-transparent'
                    }
                  `}
                />

                <div className="relative z-10">
                  <div className="flex items-center gap-2 mb-3">
                    <MapPin
                      className={`w-3.5 h-3.5 transition-colors duration-300 ${
                        isHighlighted
                          ? 'text-blue-400'
                          : 'text-blue-400/60 group-hover:text-blue-400'
                      }`}
                    />
                    <span className="text-[10px] sm:text-xs uppercase tracking-[0.12em] text-muted-foreground font-medium">
                      {region.city}
                    </span>
                  </div>
                  <h3
                    className={`text-xl sm:text-2xl md:text-[1.7rem] font-light text-foreground mb-2.5 transition-colors duration-300 leading-tight ${
                      isHighlighted ? 'text-blue-200' : ''
                    }`}
                  >
                    {region.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground/80 line-clamp-2 mb-3.5 leading-relaxed">
                    {region.tagline}
                  </p>
                  <div className="flex gap-3 text-[10px] sm:text-xs text-muted-foreground/60">
                    <span>{region.pastEvents} Events</span>
                    <span className="text-muted-foreground/30">·</span>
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