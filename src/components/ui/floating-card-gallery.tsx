"use client";

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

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

const FloatingCardGallery = ({
  cards = [],
  accentColor = 'rgba(6, 182, 212, 0.5)',
  maxCards = 6,
  className,
}: FloatingCardGalleryProps) => {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const x = (e.clientX - rect.left - rect.width / 2) / 25;
      const y = (e.clientY - rect.top - rect.height / 2) / 25;
      setMousePosition({ x, y });
    };

    const currentRef = containerRef.current;
    if (currentRef) {
      currentRef.addEventListener('mousemove', handleMouseMove);
    }
    return () => {
      if (currentRef) {
        currentRef.removeEventListener('mousemove', handleMouseMove);
      }
    };
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === 'Enter' || e.key === ' ') {
      setActiveIndex(activeIndex === index ? null : index);
    }
  };

  const displayCards = cards.slice(0, maxCards);

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative min-h-screen w-full overflow-hidden flex items-center justify-center p-8',
        className
      )}
      style={{
        perspective: '1500px',
      }}
    >
      {/* Ambient background particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full bg-white opacity-10"
            style={{
              width: `${Math.random() * 6 + 1}px`,
              height: `${Math.random() * 6 + 1}px`,
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              animation: `float ${Math.random() * 10 + 20}s linear infinite`,
              animationDelay: `${Math.random() * 20}s`,
            }}
          />
        ))}
      </div>

      <motion.div
        className="relative grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 z-10 w-full max-w-7xl"
        style={{
          transform: `rotateX(${-mousePosition.y}deg) rotateY(${mousePosition.x}deg)`,
          transformStyle: 'preserve-3d',
          willChange: 'transform',
        }}
      >
        {displayCards.map((card, index) => (
          <motion.div
            key={index}
            className="relative group cursor-pointer"
            onClick={() => setActiveIndex(activeIndex === index ? null : index)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            tabIndex={0}
            aria-expanded={activeIndex === index}
            initial={{ opacity: 0, y: 50 }}
            animate={{
              opacity: 1,
              y: 0,
              z: activeIndex === index ? 100 : 0,
              scale: activeIndex === index ? 1.05 : 1,
            }}
            transition={{
              duration: 0.6,
              delay: index * 0.1,
              type: 'spring',
              stiffness: 100,
            }}
            whileHover={{
              z: 30,
              scale: 1.03,
              transition: { duration: 0.2 },
            }}
            style={{ transformStyle: 'preserve-3d' }}
          >
            {/* Glow effect */}
            <motion.div
              className="absolute -inset-0.5 rounded-xl opacity-0 group-hover:opacity-100"
              animate={{
                opacity: activeIndex === index ? 0.6 : 0,
                boxShadow: `0 0 40px 2px ${accentColor}`,
              }}
              transition={{ duration: 0.4 }}
              style={{
                background: `linear-gradient(135deg, ${accentColor}, transparent 80%)`,
              }}
            />

            {/* Card content */}
            <motion.div
              className="relative rounded-xl bg-neutral-900/80 backdrop-blur-sm border border-white/10 p-6 h-full flex flex-col overflow-hidden"
              style={{
                transformStyle: 'preserve-3d',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
              }}
            >
              {/* Floating glow orb */}
              <div
                className="absolute -right-4 -top-4 w-24 h-24 rounded-full bg-gradient-to-r from-cyan-500 to-blue-500 opacity-50 blur-xl"
                style={{
                  transform: `translateZ(${Math.random() * 10 + 10}px)`,
                }}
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
                  style={{
                    transform: 'translateZ(20px)',
                  }}
                />
              </div>

              {/* Card text */}
              <motion.div style={{ transform: 'translateZ(30px)' }} transition={{ duration: 0.4 }}>
                <h3 className="text-xl font-bold text-white mb-2">{card.title}</h3>
                <p className="text-neutral-400 text-sm mb-4 line-clamp-2">{card.description}</p>
              </motion.div>

              <div className="mt-auto flex items-center justify-between" style={{ transform: 'translateZ(40px)' }}>
                <div className="flex items-center">
                  <div className="w-8 h-8 rounded-full overflow-hidden border-2 border-cyan-500">
                    <img src={card.avatar} alt={card.author} className="w-full h-full object-cover" />
                  </div>
                  <span className="ml-2 text-xs text-neutral-500">{card.author}</span>
                </div>

                <span className="text-xs font-medium px-2 py-1 rounded bg-white/5 text-neutral-300 border border-white/10">
                  {card.category}
                </span>
              </div>
            </motion.div>

            {/* Expanded content overlay */}
            <AnimatePresence>
              {activeIndex === index && (
                <motion.div
                  className="absolute inset-0 bg-neutral-950/95 backdrop-blur-md rounded-xl p-6 z-50"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.3 }}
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
                    <button className="px-6 py-2 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-medium hover:from-cyan-500 hover:to-blue-500 transform transition hover:-translate-y-1">
                      Learn More
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
};

export default FloatingCardGallery;