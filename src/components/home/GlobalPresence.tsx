'use client';

import React, { Component, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { MapPin, ArrowRight } from 'lucide-react';
import dynamic from 'next/dynamic';
import { regions } from '@/lib/data';
import { useNavigation } from '@/store/navigation';
import { useScrollReveal } from '@/hooks/use-animations';
import { BorderBeamPanel } from '@/components/ui/border-beam-panel';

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

// ── Animation variants ──
const headingVariants = {
  hidden: { opacity: 0, y: 30, filter: 'blur(8px)' },
  visible: {
    opacity: 1, y: 0, filter: 'blur(0px)',
    transition: { duration: 1.2, ease: [0.16, 1, 0.3, 1] },
  },
};

const subtitleVariants = {
  hidden: { opacity: 0, y: 20, filter: 'blur(6px)' },
  visible: {
    opacity: 1, y: 0, filter: 'blur(0px)',
    transition: { duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.2 },
  },
};

const labelVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.1 },
  },
};

export default function GlobalPresence() {
  const navigate = useNavigation((s) => s.navigate);
  const { ref, isVisible } = useScrollReveal(0.05);

  return (
    <section
      id="regions"
      className="relative w-full overflow-hidden"
      ref={ref}
    >
      {/* Hidden anchor for scroll tracking */}

      {/* ── Globe Area ── */}
      <div className="relative w-full bg-black">

        {/* ══════════════════════════════════════════════════════════════
            DEPTH LAYERS (back → front):
            1. Cinematic starfield (3 parallax layers)
            2. Faint blue nebula (3% opacity, huge blur)
            3. Volumetric dust (subtle warm particles)
            4. Faint aurora streak
            5. Blue radial glow behind globe
            6. Earth + atmosphere (R3F Canvas)
            7. HTML text + UI
            ══════════════════════════════════════════════════════════════ */}

        {/* LAYER 1: Cinematic starfield — tiny dots, no blobs */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          <CinematicStars />
        </div>

        {/* LAYER 2: Faint blue nebula — 3% opacity, massive, barely visible */}
        <div
          className="absolute inset-0 z-[1] pointer-events-none"
          style={{
            background: 'radial-gradient(ellipse 80% 60% at 55% 45%, rgba(25, 60, 140, 0.03) 0%, transparent 70%)',
          }}
        />

        {/* LAYER 3: Volumetric dust — very subtle warm/cool particles */}
        <div
          className="absolute inset-0 z-[1] pointer-events-none"
          style={{
            background: 'radial-gradient(ellipse 120% 80% at 30% 60%, rgba(40, 30, 80, 0.015) 0%, transparent 50%), radial-gradient(ellipse 100% 70% at 75% 35%, rgba(20, 50, 100, 0.012) 0%, transparent 55%)',
          }}
        />

        {/* LAYER 4: Faint aurora behind earth */}
        <div
          className="absolute left-1/2 top-[35%] -translate-x-1/2 z-[1] pointer-events-none"
          style={{
            width: '120%',
            height: '280px',
            background: 'linear-gradient(90deg, transparent 10%, rgba(35, 100, 200, 0.018) 30%, rgba(50, 160, 230, 0.028) 50%, rgba(35, 80, 180, 0.018) 70%, transparent 90%)',
            filter: 'blur(50px)',
          }}
        />

        {/* LAYER 5: Blue radial glow behind globe (earth shadow light) */}
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[40%] z-[2] pointer-events-none"
          style={{
            width: '800px',
            height: '800px',
            background: 'radial-gradient(circle, rgba(25, 70, 170, 0.06) 0%, rgba(15, 50, 130, 0.03) 35%, transparent 65%)',
            filter: 'blur(100px)',
          }}
        />

        {/* ═══ HTML LAYER: Title ═══ */}

        {/* Label pill — glass morphism */}
        <motion.div
          initial="hidden"
          animate={isVisible ? 'visible' : 'hidden'}
          variants={labelVariants}
          className="relative z-20 flex justify-center pt-12 sm:pt-16 md:pt-20 pointer-events-none"
        >
          <div
            className="px-5 py-3 rounded-full pointer-events-auto"
            style={{
              background: 'rgba(255,255,255,0.04)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              border: '1px solid rgba(255,255,255,0.06)',
            }}
          >
            <span className="section-label">Where We Connect</span>
          </div>
        </motion.div>

        {/* Heading — clean white, tiny cyan glow */}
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

        {/* Subtitle — editorial typography */}
        <motion.div
          initial="hidden"
          animate={isVisible ? 'visible' : 'hidden'}
          variants={subtitleVariants}
          className="relative z-20 pb-4 text-center pointer-events-none"
        >
          <p className="subtitle-editorial max-w-[420px] mx-auto px-4">
            Across 8 strategic markets spanning Africa and the Middle East
          </p>
        </motion.div>

        {/* ═══ R3F LAYER: Globe ═══ */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={isVisible ? { opacity: 1 } : {}}
          transition={{ duration: 1.6, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 w-full h-[650px] sm:h-[780px] md:h-[900px] lg:h-[1000px]"
        >
          <GlobeErrorBoundary>
            <PremiumGlobe className="absolute inset-0" autoRotateSpeed={0.5} />
          </GlobeErrorBoundary>
        </motion.div>

        {/* Clean buffer */}
        <div className="h-20 sm:h-24 bg-black" />
      </div>

      {/* ── Region Cards ── */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-32">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5 items-stretch">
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
              className="cursor-pointer group h-full"
            >
              <BorderBeamPanel
                beams={2}
                thickness={1.5}
                radius={16}
                glow
                className="h-full flex flex-col p-5 sm:p-6 md:p-7"
              >
                <div className="relative z-10 flex flex-col flex-1">
                  <div className="flex items-center gap-2 mb-3">
                    <MapPin className="w-3.5 h-3.5 text-[var(--cbs-accent,#6EE7FF)] opacity-70" />
                    <span className="text-[10px] sm:text-xs uppercase tracking-[0.12em] text-[var(--cbs-muted,#7a8ea3)] font-medium">
                      {region.city}
                    </span>
                  </div>
                  <h3 className="text-xl sm:text-2xl md:text-[1.7rem] font-semibold text-[var(--cbs-fg,#f8fafc)] mb-2.5 leading-tight">
                    {region.name}
                  </h3>
                  <p className="text-sm text-[var(--cbs-fg-secondary,#cbd5e1)] line-clamp-2 mb-auto leading-relaxed">
                    {region.tagline}
                  </p>
                  <div className="flex items-center justify-between mt-4">
                    <div className="flex gap-3 text-[10px] sm:text-xs text-[var(--cbs-muted,#7a8ea3)]">
                      <span>{region.pastEvents === 1 ? '1 Event' : `${region.pastEvents} Events`}</span>
                      <span className="opacity-40">·</span>
                      <span>{region.totalDelegates.toLocaleString()} Delegates</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[var(--cbs-accent,#6EE7FF)] opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  </div>
                </div>
              </BorderBeamPanel>
            </motion.div>
          ))}
        </div>
      </div>

      {/* ── Film grain overlay — 2% opacity, barely visible ── */}
      <div
        className="fixed inset-0 z-50 pointer-events-none"
        style={{
          opacity: 0.02,
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E")`,
          backgroundRepeat: 'repeat',
          backgroundSize: '128px 128px',
          mixBlendMode: 'overlay',
        }}
      />
    </section>
  );
}
