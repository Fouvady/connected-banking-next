'use client';

import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import dynamic from 'next/dynamic';
import { GradientButton } from '@/components/ui/gradient-button';
import { useNavigation } from '@/store/navigation';
import { ContainerScroll } from '@/components/ui/container-scroll-animation';
import { GlowOrbs } from '@/components/ui/glow-orbs';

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
    <section id="hero" className="relative z-[100]">
      {/* ── Global LineWaves — covers BOTH Part 1 & Part 2 with 3D flowing effect ──
           Mask gradient creates a smooth horizon-style fade-out at the bottom so
           the waves dissolve into darkness instead of cutting off sharply. */}
      {/* ── LineWaves — extends 50vh BELOW the hero section, fading out smoothly ── */}
      <div
        className="absolute top-0 left-0 right-0 z-0 pointer-events-none"
        style={{
          bottom: '-50vh',
          opacity: 0.5,
          WebkitMaskImage: 'linear-gradient(to bottom, #000 0%, #000 45%, rgba(0,0,0,0.9) 60%, rgba(0,0,0,0.5) 75%, rgba(0,0,0,0.15) 90%, transparent 100%)',
          maskImage: 'linear-gradient(to bottom, #000 0%, #000 45%, rgba(0,0,0,0.9) 60%, rgba(0,0,0,0.5) 75%, rgba(0,0,0,0.15) 90%, transparent 100%)',
        }}
      >
        <LineWaves
          speed={0.08}
          innerLineCount={18}
          outerLineCount={24}
          warpIntensity={0.65}
          rotation={-45}
          edgeFadeWidth={0.15}
          colorCycleSpeed={0.2}
          brightness={0.40}
          color1="#003bff"
          color2="#6EE7FF"
          color3="#e6e1eb"
          enableMouseInteraction={true}
          mouseInfluence={1.2}
        />
      </div>

      {/* ── Glow Orbs — atmospheric lighting across full hero ── */}
      <GlowOrbs
        topColor="rgba(110, 231, 255, 0.65)"
        bottomColor="rgba(99, 102, 241, 0.50)"
        className="z-[1]"
      />

      {/* ── Part 1: Illuminated Glow Text Hero ── */}
      <div className="relative min-h-screen flex flex-wrap items-center justify-center overflow-hidden">
        {/* Soft radial vignette behind text for contrast */}
        <div
          className="absolute inset-0 z-[2] pointer-events-none"
          style={{
            background: 'radial-gradient(ellipse 65% 55% at 50% 50%, rgba(0,0,0,0.35) 0%, transparent 75%)',
          }}
        />

        {/* ── Illuminated Text ── */}
        <div className="relative z-10 flex flex-col items-center px-5 py-20">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ delay: 0.1, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="text-center"
          >
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: 0.25, duration: 0.5, ease: 'easeOut' }}
              className="text-[44px] sm:text-[60px] md:text-[80px] lg:text-[96px] xl:text-[110px] illuminated-hero-text text-center"
            >
              CONNECTED
              <br />
              <span className="illuminated-hero-text--accent">BANKING</span>
              <br />
              SUMMIT
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: 0.4, duration: 0.4, ease: 'easeOut' }}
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
          viewport={{ once: true, amount: 0.2 }}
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

        {/* Bottom fade — smooths the LineWaves/GlowOrbs into black at Part 1 boundary */}
        <div
          className="absolute bottom-0 left-0 right-0 h-[35vh] pointer-events-none z-[5]"
          style={{
            background:
              'linear-gradient(to top, #000000 0%, rgba(0,0,0,0.85) 25%, rgba(0,0,0,0.5) 50%, transparent 100%)',
          }}
        />
      </div>

      {/* ── Part 2: Container Scroll Animation ── */}
      <div className="relative z-[3]">
        <ContainerScroll
          titleComponent={
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.8, delay: 0.2 }}
            >
              <p className="section-label mb-8">
                Connecting Financial Leaders Across the Region
              </p>
              <h2 className="text-3xl md:text-5xl lg:text-6xl illuminated-section-heading leading-[1.05]">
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
                <span className="illuminated-hero-subtitle text-xs uppercase tracking-widest text-[#6EE7FF]/80">
                  Live Across 8 Regions
                </span>
              </div>
              <h3 className="illuminated-section-heading text-lg md:text-2xl font-light mb-1.5">
                5,000+ Delegates · 300+ Speakers · 200+ Sponsors
              </h3>
              <p className="illuminated-hero-subtitle text-xs md:text-base max-w-lg">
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
                  <div className="text-base md:text-lg font-semibold text-foreground illuminated-hero-subtitle">{stat.value}</div>
                  <div className="text-[9px] md:text-[10px] uppercase tracking-widest text-muted-foreground illuminated-hero-subtitle">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </ContainerScroll>

        {/* CTA Buttons — well below the tablet, with generous breathing room */}
        <div className="relative z-10 pt-8 pb-10 flex justify-center px-5">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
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

        {/* Scroll indicator — anchored to bottom with proper padding */}
        <div className="flex justify-center pb-12 pt-6">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ delay: 0.5, duration: 1 }}
            className="flex flex-col items-center gap-2"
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
      </div>

    </section>
  );
}
