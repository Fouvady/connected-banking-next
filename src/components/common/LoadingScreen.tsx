'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ProgressiveFluxLoader } from '@/components/ui/progressive-flux-loader';
import type { ProgressiveFluxPhase } from '@/components/ui/progressive-flux-loader';

const LOADING_PHASES: ProgressiveFluxPhase[] = [
  { at: 0, label: 'connecting' },
  { at: 20, label: 'loading regions' },
  { at: 50, label: 'preparing speakers' },
  { at: 80, label: 'almost ready' },
  { at: 100, label: 'welcome' },
];

interface LoadingScreenProps {
  onComplete: () => void;
}

export default function LoadingScreen({ onComplete }: LoadingScreenProps) {
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);

  // Faster loading sequence — 2.0s total (was 3.7s)
  useEffect(() => {
    let current = 0;
    const intervals: ReturnType<typeof setTimeout>[] = [];

    const t1 = setTimeout(() => { current = 20; setProgress(current); }, 80);
    const t2 = setTimeout(() => { current = 45; setProgress(current); }, 350);
    const t3 = setTimeout(() => { current = 65; setProgress(current); }, 700);
    const t4 = setTimeout(() => { current = 82; setProgress(current); }, 1100);
    const t5 = setTimeout(() => { current = 94; setProgress(current); }, 1500);
    const t6 = setTimeout(() => { current = 100; setProgress(100); }, 1800);

    intervals.push(t1, t2, t3, t4, t5, t6);
    return () => intervals.forEach(clearTimeout);
  }, []);

  const handleComplete = useCallback(() => {
    setTimeout(() => {
      setExiting(true);
      setTimeout(() => {
        onComplete();
      }, 500);
    }, 400);
  }, [onComplete]);

  return (
    <AnimatePresence>
      {!exiting && (
        <motion.div
          key="loading-screen"
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-black"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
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
            transition={{ duration: 0.6, delay: 0.05 }}
            className="relative z-10 mb-10 text-center"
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
            transition={{ duration: 0.6, delay: 0.2 }}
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
            transition={{ duration: 0.8, delay: 0.5 }}
            className="relative z-10 mt-14 text-[10px] uppercase tracking-[0.4em] text-white/15"
          >
            2026 Season
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}