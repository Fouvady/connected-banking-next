'use client';

import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import Image from 'next/image';
import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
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
            color2="#06B6D4"
            color3="#e6e1eb"
            enableMouseInteraction={true}
            mouseInfluence={2.0}
          />
        </div>

        {/* Content overlay */}
        <div className="relative z-10 flex flex-col items-center px-5">
          <motion.p
            initial={{ opacity: 0.5, y: 100 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{
              delay: 0.3,
              duration: 0.8,
              ease: 'easeInOut',
            }}
            className="py-4 text-center text-4xl font-medium tracking-tight md:text-7xl bg-gradient-to-br from-slate-200 via-slate-100 to-slate-300 bg-clip-text text-transparent"
          >
            CONNECTED
            <br />
            <span className="text-5xl md:text-7xl lg:text-8xl font-light">
              BANKING
            </span>
            <br />
            SUMMIT
          </motion.p>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.8 }}
            className="text-base md:text-lg max-w-xl mx-auto mt-6 font-light text-center text-slate-400"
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
          <span className="text-xs uppercase tracking-widest text-white/30">
            Scroll to explore
          </span>
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          >
            <ChevronDown className="w-5 h-5 text-white/20" />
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
              <p className="text-xs md:text-sm uppercase tracking-[0.3em] text-muted-foreground mb-5">
                Connecting Financial Leaders Across the Region
              </p>
              <h2 className="text-3xl md:text-5xl lg:text-6xl font-extralight tracking-tight gradient-text leading-[0.9]">
                The Future of
                <br />
                Banking is Connected
              </h2>
            </motion.div>
          }
        >
          <div className="relative w-full h-full rounded-xl overflow-hidden">
            <Image
              src="https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1400&q=80"
              alt="Connected Banking Summit Conference"
              fill
              className="object-cover"
              unoptimized
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/20" />
            <div className="absolute inset-0 bg-gradient-to-r from-blue-900/20 to-transparent" />

            {/* Overlay content */}
            <div className="absolute inset-0 flex flex-col justify-end p-5 md:p-10">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
                <span className="text-xs uppercase tracking-widest text-blue-300/80">
                  Live Across 8 Regions
                </span>
              </div>
              <h3 className="text-lg md:text-2xl font-light text-white mb-1.5">
                5,000+ Delegates · 300+ Speakers · 200+ Sponsors
              </h3>
              <p className="text-xs md:text-sm text-white/50 max-w-lg">
                Join Africa &amp; the Middle East&apos;s most prestigious banking technology summit series.
              </p>
            </div>

            {/* Floating stats inside card */}
            <div className="absolute top-4 right-4 md:top-6 md:right-6 flex flex-col gap-1.5">
              {[
                { value: '80+', label: 'Countries' },
                { value: '50+', label: 'Events' },
                { value: '2025', label: 'Season' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="glass rounded-lg px-2.5 py-1.5 text-right"
                >
                  <div className="text-base md:text-lg font-light text-foreground">{stat.value}</div>
                  <div className="text-[9px] md:text-[10px] uppercase tracking-widest text-muted-foreground">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </ContainerScroll>

        {/* CTA Buttons */}
        <div className="relative z-10 -mt-48 md:-mt-36 mb-16 flex justify-center px-0">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="w-full max-w-5xl flex flex-col sm:flex-row gap-0 overflow-hidden rounded-b-[26px]"
          >
            <button
              onClick={() => navigate('events')}
              className="btn-luxury btn-primary-luxury flex-1 py-4 text-sm !rounded-none sm:!rounded-l-[26px] sm:!rounded-r-none border-r-0"
            >
              Explore Events
            </button>
            <button
              onClick={() => navigate('sponsors')}
              className="btn-luxury flex-1 py-4 text-sm !rounded-none sm:!rounded-r-[26px] sm:!rounded-l-none border-l-0"
            >
              Become a Sponsor
            </button>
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
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-xs md:text-sm uppercase tracking-[0.3em] text-white/50 mb-5"
          >
            Redefining Financial Services
          </motion.p>
          <motion.h2
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.4 }}
            className="text-4xl md:text-6xl lg:text-7xl font-extralight tracking-tight text-white leading-[0.95] max-w-4xl"
          >
            Where Innovation
            <br />
            <span className="bg-gradient-to-r from-blue-400 via-cyan-400 to-blue-400 bg-clip-text text-transparent">
              Meets Banking
            </span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.8 }}
            className="text-white/40 text-base md:text-lg max-w-xl mx-auto mt-6"
          >
            Discover cutting-edge technologies, forge strategic partnerships,
            and shape the future of financial services across the region.
          </motion.p>
        </div>
      </div>
    </section>
  );
}