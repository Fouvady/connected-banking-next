'use client';

import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import dynamic from 'next/dynamic';
import { GradientButton } from '@/components/ui/gradient-button';
import { useNavigation } from '@/store/navigation';
import { ContainerScroll } from '@/components/ui/container-scroll-animation';

const LineWaves = dynamic(() => import('@/components/ui/LineWaves').catch((err) => {
  console.error('[Hero] Failed to load LineWaves:', err);
  return { default: () => null };
}), {
  ssr: false,
  loading: () => null,
});

export default function Hero() {
  const navigate = useNavigation((s) => s.navigate);

  return (
    <section id="hero" className="relative overflow-hidden">
      {/* ── Part 1: Illuminated Glow Text Hero ── */}
      <div className="relative min-h-screen flex flex-wrap items-center justify-center overflow-hidden bg-black">
        {/* ── Background glow orbs (illuminated hero technique) ── */}
        <div className="absolute h-full w-full max-w-[44em]">
          <div className="shadow-bgt absolute size-full translate-[0_-70%] scale-[1.2] animate-[onloadbgt_1s_ease-in-out_forwards] rounded-[100em] opacity-60" />
          <div className="shadow-bgb absolute size-full translate-[0_70%] scale-[1.2] animate-[onloadbgb_1s_ease-in-out_forwards] rounded-[100em] opacity-60" />
        </div>

        {/* Subtle LineWaves overlay */}
        <div className="absolute inset-0 z-[1] opacity-40">
          <LineWaves
            speed={0.15}
            innerLineCount={10}
            outerLineCount={12}
            warpIntensity={0.5}
            rotation={-45}
            edgeFadeWidth={0.4}
            colorCycleSpeed={0.4}
            brightness={0.10}
            color1="#003bff"
            color2="#6EE7FF"
            color3="#e6e1eb"
            enableMouseInteraction={true}
            mouseInfluence={1.0}
          />
        </div>

        {/* ── Illuminated Text ── */}
        <div className="relative z-10 flex flex-col items-center px-5 py-20">
          <motion.div
            initial={{ opacity: 0, y: 60, scale: 0.96 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
              delay: 0.2,
              duration: 0.9,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="text-center"
          >
            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.7, ease: 'easeOut' }}
              className="text-[44px] sm:text-[60px] md:text-[80px] lg:text-[96px] xl:text-[110px] font-extrabold leading-[0.88] tracking-[-2px] illuminated-hero-text"
            >
              CONNECTED
              <br />
              <span className="illuminated-hero-text--accent">BANKING</span>
              <br />
              SUMMIT
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8, duration: 0.6, ease: 'easeOut' }}
              className="illuminated-hero-subtitle text-[17px] md:text-[20px] max-w-[560px] mx-auto mt-10 text-center md:whitespace-nowrap"
            >
              Africa &amp; Middle East&apos;s Premier Banking Event
            </motion.p>
          </motion.div>
        </div>

        {/* Bottom scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ delay: 1.2, duration: 1 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 z-10"
        >
          <span className="text-xs uppercase tracking-widest text-white/25">
            Scroll to explore
          </span>
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          >
            <ChevronDown className="w-5 h-5 text-white/15" />
          </motion.div>
        </motion.div>

        {/* ── SVG Filter: Multi-layered cyan/blue glow ── */}
        <svg
          className="absolute -z-1 h-0 w-0"
          width="1440px"
          height="300px"
          viewBox="0 0 1440 300"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <filter
              id="glow-cbs"
              colorInterpolationFilters="sRGB"
              x="-50%"
              y="-200%"
              width="200%"
              height="500%"
            >
              {/* Layer 0: Sharp white-cyan glow */}
              <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur4" />
              {/* Layer 1: Warm cyan spread */}
              <feGaussianBlur in="SourceGraphic" stdDeviation="19" result="blur19" />
              {/* Layer 2: Core cyan bloom */}
              <feGaussianBlur in="SourceGraphic" stdDeviation="9" result="blur9" />
              {/* Layer 3-7: Wide atmospheric glow */}
              <feGaussianBlur in="SourceGraphic" stdDeviation="30" result="blur30" />

              <feColorMatrix in="blur4" result="c0" type="matrix"
                values="0.90 0 0 0 0.10
                        0 0.95 0 0 0.05
                        0 0 1.00 0 0
                        0 0 0 0.85 0" />
              <feOffset in="c0" result="l0" dx="0" dy="0" />

              <feColorMatrix in="blur19" result="c1" type="matrix"
                values="0.30 0 0 0 0
                        0 0.85 0 0 0
                        0 0 1.00 0 0
                        0 0 0 1 0" />
              <feOffset in="c1" result="l1" dx="0" dy="2" />

              <feColorMatrix in="blur9" result="c2" type="matrix"
                values="0.55 0 0 0 0
                        0 0.75 0 0 0
                        0 0 1.00 0 0
                        0 0 0 0.65 0" />
              <feOffset in="c2" result="l2" dx="0" dy="2" />

              <feColorMatrix in="blur30" result="c3" type="matrix"
                values="0.20 0 0 0 0
                        0 0.60 0 0 0
                        0 0 1.00 0 0
                        0 0 0 1 0" />
              <feOffset in="c3" result="l3" dx="0" dy="2" />

              <feColorMatrix in="blur30" result="c4" type="matrix"
                values="0.15 0 0 0 0
                        0 0.30 0 0 0
                        0 0 0.60 0 0
                        0 0 0 1 0" />
              <feOffset in="c4" result="l4" dx="0" dy="16" />

              <feColorMatrix in="blur30" result="c5" type="matrix"
                values="0.10 0 0 0 0
                        0 0.25 0 0 0
                        0 0 0.50 0 0
                        0 0 0 1 0" />
              <feOffset in="c5" result="l5" dx="0" dy="64" />

              <feColorMatrix in="blur30" result="c6" type="matrix"
                values="0.05 0 0 0 0
                        0 0.15 0 0 0
                        0 0 0.35 0 0
                        0 0 0 1 0" />
              <feOffset in="c6" result="l6" dx="0" dy="64" />

              <feColorMatrix in="blur30" result="c7" type="matrix"
                values="0 0 0 0 0
                        0 0 0 0 0
                        0 0 0 0 0
                        0 0 0 0.50 0" />
              <feOffset in="c7" result="l7" dx="0" dy="64" />

              <feMerge>
                <feMergeNode in="l7" />
                <feMergeNode in="l6" />
                <feMergeNode in="l5" />
                <feMergeNode in="l4" />
                <feMergeNode in="l3" />
                <feMergeNode in="l2" />
                <feMergeNode in="l1" />
                <feMergeNode in="l0" />
                <feMergeNode in="l0" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
        </svg>
      </div>

      {/* ── Part 2: Container Scroll Animation ── */}
      <div className="relative">
        <ContainerScroll
          titleComponent={
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
            >
              <p className="section-label mb-5">
                Connecting Financial Leaders Across the Region
              </p>
              <h2 className="text-3xl md:text-5xl lg:text-6xl editorial-heading leading-[1.05]">
                The Future of
                <br />
                Banking is Connected
              </h2>
            </motion.div>
          }
        >
          <div className="relative w-full h-full rounded-xl overflow-hidden bg-black">
            <img
              src="/hero-tablet-bg.png"
              alt="Connected Banking Summit"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/20" />
            <div className="absolute inset-0 bg-gradient-to-r from-cyan-900/20 to-transparent" />

            <div className="absolute inset-0 flex flex-col justify-end p-5 md:p-10">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-2 h-2 rounded-full bg-[#6EE7FF] animate-pulse" />
                <span className="text-xs uppercase tracking-widest text-[#6EE7FF]/80">
                  Live Across 8 Regions
                </span>
              </div>
              <h3 className="text-lg md:text-2xl font-light text-white mb-1.5">
                5,000+ Delegates · 300+ Speakers · 200+ Sponsors
              </h3>
              <p className="text-xs md:text-base text-white/50 max-w-lg">
                Join Africa &amp; the Middle East&apos;s most prestigious banking technology summit series.
              </p>
            </div>

            <div className="absolute top-4 right-4 md:top-6 md:right-6 flex flex-col gap-1.5">
              {[
                { value: '80+', label: 'Countries' },
                { value: '50+', label: 'Events' },
                { value: '2026', label: 'Season' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="glass rounded-lg px-2.5 py-1.5 text-right"
                >
                  <div className="text-base md:text-lg font-semibold text-foreground">{stat.value}</div>
                  <div className="text-[9px] md:text-[10px] uppercase tracking-widest text-muted-foreground">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </ContainerScroll>

        {/* CTA Buttons */}
        <div className="relative z-10 -mt-48 md:-mt-36 mb-16 flex justify-center px-5">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="flex items-center gap-7"
          >
            <GradientButton
              onClick={() => navigate('events')}
            >
              Explore Events
            </GradientButton>
            <GradientButton
              variant="variant"
              onClick={() => navigate('sponsors')}
            >
              Become a Sponsor
            </GradientButton>
          </motion.div>
        </div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ delay: 0.5, duration: 1 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 z-10"
        >
          <span className="text-xs uppercase tracking-widest text-muted-foreground/50">
            Scroll to explore
          </span>
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          >
            <ChevronDown className="w-5 h-5 text-muted-foreground/40" />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
