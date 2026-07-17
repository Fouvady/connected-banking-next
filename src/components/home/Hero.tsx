'use client';

import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import dynamic from 'next/dynamic';
import { GradientButton } from '@/components/ui/gradient-button';
import { useNavigation } from '@/store/navigation';
import { ContainerScroll } from '@/components/ui/container-scroll-animation';
import { ShaderAnimation } from '@/components/ui/shader-animation';

const LineWaves = dynamic(() => import('@/components/ui/LineWaves'), { ssr: false });

export default function Hero() {
  const navigate = useNavigation((s) => s.navigate);

  return (
    <section id="hero" className="relative overflow-hidden">
      {/* ── Part 1: LineWaves Background ── */}
      <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-black">
        <div className="absolute inset-0 z-0">
          <LineWaves
            speed={0.3}
            innerLineCount={24}
            outerLineCount={28}
            warpIntensity={1.0}
            rotation={-45}
            edgeFadeWidth={0.25}
            colorCycleSpeed={1.0}
            brightness={0.2}
            color1="#003bff"
            color2="#6EE7FF"
            color3="#e6e1eb"
            enableMouseInteraction={true}
            mouseInfluence={2.0}
          />
        </div>

        {/* Dark focal overlay — increases readability */}
        <div
          className="absolute inset-0 z-[5] pointer-events-none"
          style={{
            background: 'radial-gradient(circle at 50% 50%, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0.18) 35%, transparent 65%)',
          }}
        />

        {/* Architectural headline */}
        <div className="relative z-10 flex flex-col items-center px-5">
          {/* Very subtle ambient light */}
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1000px] h-[600px] rounded-full pointer-events-none"
            style={{
              background: 'radial-gradient(ellipse 70% 45% at 50% 50%, rgba(200, 220, 240, 0.018) 0%, transparent 70%)',
            }}
          />

          {/* SVG Filters — Fresnel edge detection per-letter */}
          <svg className="absolute w-0 h-0" aria-hidden="true" style={{ position: 'absolute' }}>
            <defs>
              <filter id="fresnel-edge" x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
                <feMorphology operator="dilate" radius="1.5" in="SourceAlpha" result="dilated" />
                <feComposite operator="out" in="dilated" in2="SourceAlpha" result="edge-ring" />
                <feGaussianBlur stdDeviation="1.2" in="edge-ring" result="soft-edge" />
                <feFlood floodColor="#c0d0ff" floodOpacity="0.20" result="tint" />
                <feComposite operator="in" in="tint" in2="soft-edge" result="fresnel-glow" />
                <feMerge>
                  <feMergeNode in="fresnel-glow" />
                </feMerge>
              </filter>
            </defs>
          </svg>

          {/* 3D depth shadow + Fresnel wrapper */}
          <div className="hero-headline__shadow relative">
            {/* Layer 1: Fresnel edge highlights (SVG filter, per-letter geometry) */}
            <div
              className="headline-fresnel-copy"
              style={{ filter: 'url(#fresnel-edge)' }}
              aria-hidden="true"
            >
              <h1
                className="text-[44px] sm:text-[56px] md:text-[76px] lg:text-[96px] xl:text-[110px] text-center text-white/0"
                style={{ maxWidth: 700 }}
              >
                CONNECTED<br />BANKING<br />SUMMIT
              </h1>
            </div>

            {/* Layer 2+3: Main 3D text + Chromatic aberration overlay */}
            <div className="relative">
              {/* Main material text with specular sweep */}
              <motion.h1
                initial={{ opacity: 0.5, y: 80 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{
                  delay: 0.3,
                  duration: 0.8,
                  ease: 'easeInOut',
                }}
                className="text-[44px] sm:text-[56px] md:text-[76px] lg:text-[96px] xl:text-[110px] glass-headline text-center"
                style={{ maxWidth: 700 }}
              >
                <span className="letter-reflect" data-d="0">C</span><span className="letter-reflect" data-d="1">O</span>NNECTED
                <br />
                <span className="glass-headline--light"><span className="letter-reflect" data-d="3">B</span>ANKIN<span className="letter-reflect" data-d="5">G</span></span>
                <br />
                S<span className="letter-reflect" data-d="4">U</span>MMIT
              </motion.h1>

              {/* Chromatic aberration overlay — 4D prismatic edge effect */}
              <div className="text-chromatic" aria-hidden="true">
                <h1
                  className="text-[44px] sm:text-[56px] md:text-[76px] lg:text-[96px] xl:text-[110px] text-center"
                  style={{ maxWidth: 700 }}
                >
                  CONNECTED<br />BANKING<br />SUMMIT
                </h1>
              </div>
            </div>
          </div>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.8 }}
            className="glass-headline__subtitle text-[20px] md:text-[22px] max-w-[700px] mx-auto mt-11 text-center md:whitespace-nowrap"
          >
            Africa &amp; Middle East&apos;s Premier Banking Event
          </motion.p>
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

            {/* Overlay content */}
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

            {/* Floating stats inside card */}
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

      {/* ── Part 3: Shader Lines Background ── */}
      <div className="relative h-[600px] md:h-[800px] overflow-hidden bg-black">
        <ShaderAnimation />
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center text-center px-6">
          <motion.p
            initial={{ opacity: 0, y: 30, filter: 'blur(10px)' }}
            whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="section-label text-xs md:text-sm mb-5"
          >
            Redefining Financial Services
          </motion.p>
          <motion.h2
            initial={{ opacity: 0, y: 40, filter: 'blur(10px)' }}
            whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 1, delay: 0.4 }}
            className="text-4xl md:text-6xl lg:text-7xl editorial-heading leading-[1.05] max-w-4xl"
          >
            Where Innovation
            <br />
            <span style={{ color: 'rgba(110, 231, 255, 0.7)' }}>
              Meets Banking
            </span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20, filter: 'blur(10px)' }}
            whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.8, delay: 0.8 }}
            className="body-text-lg text-white/40 text-base md:text-lg max-w-xl mx-auto mt-6"
          >
            Discover cutting-edge technologies, forge strategic partnerships,
            and shape the future of financial services across the region.
          </motion.p>
        </div>
      </div>
    </section>
  );
}