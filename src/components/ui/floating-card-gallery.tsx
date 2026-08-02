"use client";

import React, { useRef, useEffect, useCallback, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { GradientButton } from '@/components/ui/gradient-button';

interface FloatingCard {
  title: string;
  description: string;
  fullDescription?: string;
  image: string;
  avatar: string;
  author: string;
  category: string;
  tags?: string[];
}

interface FloatingCardGalleryProps {
  cards?: FloatingCard[];
  accentColor?: string;
  maxCards?: number;
  className?: string;
}

// Pre-compute random values once (avoid Math.random() on every render)
const PARTICLES = Array.from({ length: 6 }, () => ({
  w: Math.random() * 6 + 1,
  top: Math.random() * 100,
  left: Math.random() * 100,
  dur: Math.random() * 10 + 20,
  delay: Math.random() * 20,
  glowZ: Math.random() * 10 + 10,
}));

const FloatingCardGallery = ({
  cards = [],
  accentColor = 'rgba(6, 182, 212, 0.5)',
  maxCards = 6,
  className,
}: FloatingCardGalleryProps) => {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef(0);

  // Mouse tracking via CSS custom properties — no React re-renders
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let mouseX = 0;
    let mouseY = 0;
    let targetX = 0;
    let targetY = 0;

    const onMouseMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      targetX = (e.clientX - rect.left - rect.width / 2) / 25;
      targetY = (e.clientY - rect.top - rect.height / 2) / 25;
    };

    const tick = () => {
      // Smooth interpolation
      mouseX += (targetX - mouseX) * 0.12;
      mouseY += (targetY - mouseY) * 0.12;
      el.style.setProperty('--mx', `${mouseX}deg`);
      el.style.setProperty('--my', `${-mouseY}deg`);
      rafRef.current = requestAnimationFrame(tick);
    };

    el.addEventListener('mousemove', onMouseMove, { passive: true });
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      el.removeEventListener('mousemove', onMouseMove);
      cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent, index: number) => {
    if (e.key === 'Enter' || e.key === ' ') {
      setActiveIndex((prev) => (prev === index ? null : index));
    }
  }, []);

  const displayCards = cards.slice(0, maxCards);

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative min-h-screen w-full overflow-hidden flex items-center justify-center p-8',
        className
      )}
      style={{ perspective: '1500px' }}
    >
      {/* Ambient background particles — pure CSS animation, no JS */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {PARTICLES.map((p, i) => (
          <div
            key={i}
            className="absolute rounded-full bg-white opacity-10"
            style={{
              width: `${p.w}px`,
              height: `${p.w}px`,
              top: `${p.top}%`,
              left: `${p.left}%`,
              animation: `float ${p.dur}s linear infinite`,
              animationDelay: `${p.delay}s`,
            }}
          />
        ))}
      </div>

      {/* Card grid — transformed via CSS custom properties, no React re-renders on mouse move */}
      <div
        className="relative grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 z-10 w-full max-w-7xl"
        style={{
          transform: 'rotateX(var(--my, 0deg)) rotateY(var(--mx, 0deg))',
          transformStyle: 'preserve-3d',
          transition: 'transform 0.1s linear',
        }}
      >
        {displayCards.map((card, index) => (
          <div
            key={index}
            className="relative group cursor-pointer"
            onClick={() => setActiveIndex(activeIndex === index ? null : index)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            tabIndex={0}
            aria-expanded={activeIndex === index}
            style={{ transformStyle: 'preserve-3d' }}
          >
            {/* Glow effect */}
            <div
              className="absolute -inset-0.5 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"
              style={{
                background: `linear-gradient(135deg, ${accentColor}, transparent 80%)`,
              }}
            />

            {/* Card content */}
            <div
              className="relative rounded-xl bg-neutral-900/80 border border-white/10 p-6 h-full flex flex-col overflow-hidden"
              style={{
                transformStyle: 'preserve-3d',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
              }}
            >
              {/* Floating glow orb */}
              <div
                className="absolute -right-4 -top-4 w-24 h-24 rounded-full bg-gradient-to-r from-cyan-500 to-blue-500 opacity-50 blur-xl"
                style={{ transform: `translateZ(${PARTICLES[index % PARTICLES.length].glowZ}px)` }}
              />

              {/* Card image */}
              <div
                className="w-full h-40 mb-4 overflow-hidden rounded-lg"
                style={{ transformStyle: 'preserve-3d' }}
              >
                <img
                  src={card.image}
                  alt={card.title}
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                  style={{ transform: 'translateZ(20px)' }}
                  loading="lazy"
                  decoding="async"
                />
              </div>

              {/* Card text */}
              <div style={{ transform: 'translateZ(30px)' }}>
                <h3 className="text-xl font-bold text-white mb-2">{card.title}</h3>
                <p className="text-neutral-400 text-sm mb-4 line-clamp-2">{card.description}</p>
              </div>

              <div className="mt-auto flex items-center justify-between" style={{ transform: 'translateZ(40px)' }}>
                <div className="flex items-center">
                  <div className="w-8 h-8 rounded-full overflow-hidden border-2 border-cyan-500">
                    <img src={card.avatar} alt={card.author} className="w-full h-full object-cover" loading="lazy" decoding="async" />
                  </div>
                  <span className="ml-2 text-xs text-neutral-500">{card.author}</span>
                </div>

                <span className="text-xs font-medium px-2 py-1 rounded bg-white/5 text-neutral-300 border border-white/10">
                  {card.category}
                </span>
              </div>
            </div>

            {/* Expanded content overlay */}
            <AnimatePresence>
              {activeIndex === index && (
                <motion.div
                  className="absolute inset-0 bg-neutral-950/95 rounded-xl p-6 z-50"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.2 }}
                  style={{ transform: 'translateZ(60px)' }}
                >
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveIndex(null);
                    }}
                    className="absolute top-4 right-4 text-neutral-400 hover:text-white transition-colors"
                    aria-label="Close"
                  >
                    <X className="w-5 h-5" />
                  </button>

                  <h2 className="text-2xl font-bold text-white mb-4">{card.title}</h2>
                  <p className="text-neutral-300 mb-6">{card.fullDescription || card.description}</p>

                  {card.tags && (
                    <div className="flex flex-wrap gap-2 mb-6">
                      {card.tags.map((tag, i) => (
                        <span
                          key={i}
                          className="text-xs px-3 py-1 rounded-full bg-cyan-900/50 text-cyan-200 border border-cyan-800/30"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-auto">
                    <GradientButton size="sm">Learn More</GradientButton>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </div>
  );
};

export default React.memo(FloatingCardGallery);
