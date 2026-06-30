'use client';

import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import Image from 'next/image';
import { useNavigation } from '@/store/navigation';
import { ContainerScroll } from '@/components/ui/container-scroll-animation';

// Deterministic particle positions to avoid hydration mismatch
const PARTICLE_SEEDS = [
  [12.4, 34.7, 2.1, 18.3, 1.2], [66.2, 21.5, 1.4, 22.1, 3.8],
  [80.2, 88.8, 3.1, 16.7, 0.4], [5.2, 8.8, 1.4, 24.5, 2.1],
  [51.2, 81.5, 2.8, 19.4, 4.5], [35.6, 72.2, 2.2, 17.8, 1.9],
  [87.6, 50.3, 2.6, 20.2, 3.3], [6.0, 23.9, 1.7, 23.1, 0.8],
  [86.4, 78.4, 3.8, 15.5, 2.6], [93.8, 85.9, 1.1, 25.0, 1.5],
  [46.5, 37.4, 3.1, 18.9, 4.2], [68.1, 55.3, 2.0, 21.3, 0.3],
  [28.9, 10.5, 2.8, 16.4, 3.7], [40.0, 30.8, 2.6, 19.8, 2.9],
  [34.3, 12.7, 1.6, 22.7, 4.0], [39.4, 31.0, 2.3, 17.2, 1.1],
  [1.0, 60.7, 3.5, 15.8, 3.6], [30.4, 97.7, 2.3, 20.9, 0.7],
  [26.1, 97.7, 1.3, 24.2, 2.4], [69.0, 54.9, 1.6, 18.6, 4.3],
  [89.5, 65.3, 2.7, 19.1, 1.8], [1.0, 67.5, 3.6, 16.2, 3.0],
  [80.8, 53.5, 2.0, 21.7, 0.9], [6.9, 58.2, 2.2, 18.4, 2.5],
  [25.3, 72.1, 3.5, 17.5, 4.1], [64.5, 32.0, 1.1, 23.4, 1.6],
  [54.6, 60.4, 3.6, 15.9, 3.4], [36.2, 86.2, 2.6, 20.1, 2.2],
  [92.2, 96.3, 1.4, 22.5, 0.5], [73.1, 88.0, 2.0, 19.7, 3.9],
];

const particles = PARTICLE_SEEDS.map(([x, y, size, duration, delay], i) => ({
  id: i, x, y, size, duration, delay,
}));

export default function Hero() {
  const navigate = useNavigation((s) => s.navigate);

  return (
    <section className="relative overflow-hidden animated-gradient">
      {/* Floating particles */}
      <div className="absolute inset-0 pointer-events-none">
        {particles.map((p) => (
          <motion.div
            key={p.id}
            className="absolute rounded-full bg-black/10 dark:bg-white/20"
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: p.size,
              height: p.size,
              willChange: 'transform, opacity',
            }}
            animate={{
              y: [0, -30, 0],
              opacity: [0.15, 0.4, 0.15],
            }}
            transition={{
              duration: p.duration,
              delay: p.delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>

      {/* ── Container Scroll Animation ── */}
      <ContainerScroll
        titleComponent={
          <>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="text-xs md:text-sm uppercase tracking-[0.3em] text-muted-foreground mb-5"
            >
              Africa &amp; Middle East&apos;s Premier Banking Event
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.4 }}
              className="text-4xl md:text-6xl lg:text-7xl xl:text-8xl font-extralight tracking-tight gradient-text leading-[0.9]"
            >
              CONNECTED
              <br />
              <span className="text-5xl md:text-7xl lg:text-8xl xl:text-9xl font-light">
                BANKING
              </span>
              <br />
              SUMMIT
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.8 }}
              className="text-base md:text-lg text-muted-foreground max-w-xl mx-auto mt-6 font-light"
            >
              Connecting Financial Leaders Across Africa and the Middle East
            </motion.p>
          </>
        }
      >
        {/* ── Card content ── */}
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
              The Future of Banking is Connected
            </h3>
            <p className="text-xs md:text-sm text-white/50 max-w-lg">
              Join 5,000+ delegates, 300+ speakers, and 200+ sponsors at Africa &amp; the Middle East&apos;s most prestigious banking technology summit series.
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
                <div className="text-base md:text-lg font-light text-white">{stat.value}</div>
                <div className="text-[9px] md:text-[10px] uppercase tracking-widest text-neutral-400">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </ContainerScroll>

      {/* ── CTA Buttons — OUTSIDE scroll animation, always visible ── */}
      <div className="relative z-10 -mt-8 md:-mt-4 mb-16 flex justify-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 1.2 }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <button
            onClick={() => navigate('events')}
            className="btn-luxury btn-primary-luxury px-8 py-3.5 text-sm"
          >
            Explore Events
          </button>
          <button
            onClick={() => navigate('sponsors')}
            className="btn-luxury px-8 py-3.5 text-sm"
          >
            Become a Sponsor
          </button>
        </motion.div>
      </div>

      {/* Scroll indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2, duration: 1 }}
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
    </section>
  );
}