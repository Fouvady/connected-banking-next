'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ProgressiveFluxLoader } from '@/components/ui/progressive-flux-loader';
import type { ProgressiveFluxPhase } from '@/components/ui/progressive-flux-loader';

const LOADING_PHASES: ProgressiveFluxPhase[] = [
  { at: 0, label: 'connecting' },
  { at: 20, label: 'loading regions' },
  { at: 45, label: 'preparing speakers' },
  { at: 70, label: 'building experience' },
  { at: 90, label: 'almost ready' },
  { at: 100, label: 'welcome' },
];

interface LoadingScreenProps {
  onComplete: () => void;
}

export default function LoadingScreen({ onComplete }: LoadingScreenProps) {
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);

  // Simulate loading progress — realistic staggered pace
  useEffect(() => {
    let current = 0;
    const intervals: ReturnType<typeof setTimeout>[] = [];

    // Fast initial burst
    const t1 = setTimeout(() => { current = 15; setProgress(current); }, 100);
    const t2 = setTimeout(() => { current = 30; setProgress(current); }, 400);
    const t3 = setTimeout(() => { current = 48; setProgress(current); }, 800);
    // Mid plateau (simulating heavy asset loading)
    const t4 = setTimeout(() => { current = 60; setProgress(current); }, 1400);
    const t5 = setTimeout(() => { current = 72; setProgress(current); }, 2000);
    // Final sprint
    const t6 = setTimeout(() => { current = 85; setProgress(current); }, 2500);
    const t7 = setTimeout(() => { current = 94; setProgress(current); }, 2900);
    const t8 = setTimeout(() => { current = 100; setProgress(100); }, 3200);

    intervals.push(t1, t2, t3, t4, t5, t6, t7, t8);
    return () => intervals.forEach(clearTimeout);
  }, []);

  const handleComplete = useCallback(() => {
    // Wait a beat for the "welcome" label to animate in, then exit
    setTimeout(() => {
      setExiting(true);
      setTimeout(() => {
        onComplete();
      }, 600);
    }, 500);
  }, [onComplete]);

  return (
    <AnimatePresence>
      {!exiting && (
        <motion.div
          key="loading-screen"
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-black"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Subtle radial glow behind the loader */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 50% 60% at 50% 50%, rgba(110,231,255,0.06) 0%, transparent 70%)',
            }}
          />

          {/* Branding */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1 }}
            className="relative z-10 mb-12 text-center"
          >
            <p className="text-xs md:text-sm uppercase tracking-[0.35em] text-white/30 mb-3">
              Africa &amp; Middle East
            </p>
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-extralight tracking-tight text-white leading-[1.1]">
              CONNECTED
              <br />
              <span className="text-4xl md:text-5xl lg:text-6xl font-light">
                BANKING
              </span>
              <br />
              <span className="bg-gradient-to-r from-[#6EE7FF]/60 via-[#6EE7FF] to-[#6EE7FF]/60 bg-clip-text text-transparent">
                SUMMIT
              </span>
            </h1>
          </motion.div>

          {/* Loader */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="relative z-10 w-full max-w-sm px-8"
          >
            <ProgressiveFluxLoader
              value={progress}
              phases={LOADING_PHASES}
              loop={false}
              showLabel
              onComplete={handleComplete}
              textClassName="!text-white/40 !text-lg sm:!text-xl"
            />
          </motion.div>

          {/* Bottom tagline */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.8 }}
            className="relative z-10 mt-16 text-[10px] uppercase tracking-[0.4em] text-white/15"
          >
            2026 Season
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}