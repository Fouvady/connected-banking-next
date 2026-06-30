'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useNavigation } from '@/store/navigation';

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
  const [mousePos, setMousePos] = useState({ x: 50, y: 50 });

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      setMousePos({
        x: (e.clientX / window.innerWidth) * 100,
        y: (e.clientY / window.innerHeight) * 100,
      });
    };
    window.addEventListener('mousemove', handler);
    return () => window.removeEventListener('mousemove', handler);
  }, []);

  return (
    <section className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden animated-gradient">
      {/* Radial glow following mouse */}
      <div
        className="absolute w-[800px] h-[800px] rounded-full pointer-events-none"
        style={{
          background: `radial-gradient(circle at ${mousePos.x}% ${mousePos.y}%, rgba(59,130,246,0.08) 0%, transparent 70%)`,
          left: '50%',
          top: '50%',
          transform: 'translate(-50%, -50%)',
        }}
      />

      {/* Center glow */}
      <div className="absolute w-[600px] h-[600px] rounded-full bg-gradient-to-r from-blue-500/5 to-indigo-500/5 blur-3xl pointer-events-none" />

      {/* Particles */}
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute rounded-full bg-white/20"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: p.size,
            height: p.size,
          }}
          animate={{
            y: [0, -30, 0],
            opacity: [0.2, 0.6, 0.2],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      ))}

      {/* Content */}
      <div className="relative z-10 text-center px-4 max-w-6xl mx-auto">
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="text-xs md:text-sm uppercase tracking-[0.3em] text-neutral-500 mb-6"
        >
          Africa & Middle East&apos;s Premier Banking Event
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.4 }}
          className="text-5xl md:text-7xl lg:text-8xl xl:text-9xl font-extralight tracking-tight gradient-text leading-[0.9] mb-8"
        >
          CONNECTED
          <br />
          BANKING
          <br />
          SUMMIT
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.8 }}
          className="text-lg md:text-xl text-neutral-400 max-w-2xl mx-auto mb-12 font-light"
        >
          Connecting Financial Leaders Across Africa and the Middle East
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 1.2 }}
          className="flex flex-col sm:flex-row gap-4 justify-center"
        >
          <button
            onClick={() => navigate('events')}
            className="btn-luxury btn-primary-luxury px-8 py-4 text-base"
          >
            Explore Events
          </button>
          <button
            onClick={() => navigate('sponsors')}
            className="btn-luxury px-8 py-4 text-base"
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
        className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
      >
        <span className="text-xs uppercase tracking-widest text-neutral-600">Scroll</span>
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
        >
          <ChevronDown className="w-5 h-5 text-neutral-500" />
        </motion.div>
      </motion.div>
    </section>
  );
}