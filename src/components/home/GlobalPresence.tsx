'use client';

import React, { Component, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { MapPin } from 'lucide-react';
import dynamic from 'next/dynamic';
import { regions } from '@/lib/data';
import { useNavigation } from '@/store/navigation';
import { useScrollReveal } from '@/hooks/use-animations';

// ── Error Boundary to isolate Globe crashes ──
class GlobeErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; }
  render() {
    if (this.state.hasError) return null; // silently skip the globe
    return this.props.children;
  }
}

const PremiumGlobe = dynamic(
  () => import('@/components/ui/premium-globe'),
  { ssr: false },
);

const ATCShader = dynamic(
  () => import('@/components/ui/atc-shader'),
  { ssr: false },
);

export default function GlobalPresence() {
  const navigate = useNavigation((s) => s.navigate);
  const { ref, isVisible } = useScrollReveal(0.05);

  return (
    <section id="regions" className="relative w-full overflow-hidden" ref={ref}>
      {/* ── Globe Area ── */}
      <div className="relative w-full bg-black">
        {/* ATC animated shader background */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          <ATCShader />
        </div>
        {/* Title */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isVisible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 1, ease: [0.25, 0.1, 0.25, 1] }}
          className="relative z-20 pt-10 sm:pt-12 pb-2 text-center pointer-events-none"
        >
          <motion.p
            initial={{ opacity: 0 }}
            animate={isVisible ? { opacity: 1 } : {}}
            transition={{ duration: 0.8, delay: 0.15 }}
            className="section-label mb-3"
          >
            Where We Connect
          </motion.p>
          <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl illuminated-section-heading mb-4 leading-[1.05]">
            Global Presence
          </h2>
          <motion.p
            initial={{ opacity: 0 }}
            animate={isVisible ? { opacity: 1 } : {}}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="body-text-lg max-w-lg mx-auto px-4"
          >
            Across 8 strategic markets spanning Africa and the Middle East
          </motion.p>
        </motion.div>

        {/* ── Premium Globe ── */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={isVisible ? { opacity: 1 } : {}}
          transition={{ duration: 1.4, delay: 0.35, ease: [0.25, 0.1, 0.25, 1] }}
          className="relative z-10 w-full h-[700px] sm:h-[820px] md:h-[960px] lg:h-[1060px]"
        >
          <GlobeErrorBoundary>
            <PremiumGlobe className="absolute inset-0" autoRotateSpeed={1.0} />
          </GlobeErrorBoundary>
        </motion.div>

        {/* Clean buffer */}
        <div className="h-24 sm:h-28 bg-black" />
      </div>

      {/* ── Region Cards ── */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-32">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
          {regions.map((region, i) => (
            <motion.div
              key={region.id}
              initial={{ opacity: 0, y: 20 }}
              animate={isVisible ? { opacity: 1, y: 0 } : {}}
              transition={{
                duration: 0.7,
                delay: 0.3 + i * 0.08,
                ease: [0.25, 0.1, 0.25, 1],
              }}
              whileHover={{ y: -6, transition: { duration: 0.25 } }}
              onClick={() => navigate(region.slug)}
              className="group relative rounded-2xl p-5 sm:p-6 md:p-7 cursor-pointer overflow-hidden transition-all duration-500 glow-border glass hover:border-foreground/12"
            >
              {/* Hover glow */}
              <div className="absolute inset-0 rounded-2xl transition-all duration-500 bg-gradient-to-br from-[#6EE7FF]/0 to-[#6EE7FF]/0 group-hover:from-[#6EE7FF]/4 group-hover:to-transparent" />

              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-3">
                  <MapPin className="w-3.5 h-3.5 text-[#6EE7FF]/60 group-hover:text-[#6EE7FF] transition-colors duration-300" />
                  <span className="text-[10px] sm:text-xs uppercase tracking-[0.12em] text-muted-foreground font-medium">
                    {region.city}
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl md:text-[1.7rem] font-semibold card-title mb-2.5 transition-colors duration-300 leading-tight">
                  {region.name}
                </h3>
                <p className="card-description line-clamp-2 mb-3.5 leading-relaxed">
                  {region.tagline}
                </p>
                <div className="flex gap-3 text-[10px] sm:text-xs text-muted-foreground/60">
                  <span>{region.pastEvents === 1 ? '1 Event' : `${region.pastEvents} Events`}</span>
                  <span className="text-muted-foreground/30">·</span>
                  <span>
                    {region.totalDelegates.toLocaleString()} Delegates
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}