'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Quote } from 'lucide-react';
import Image from 'next/image';
import { testimonials } from '@/lib/data';
import { useScrollReveal } from '@/hooks/use-animations';

export default function Testimonials() {
  const [current, setCurrent] = useState(0);
  const { ref, isVisible } = useScrollReveal(0.1);

  const next = useCallback(() => {
    setCurrent((c) => (c + 1) % testimonials.length);
  }, []);

  useEffect(() => {
    if (!isVisible) return;
    const interval = setInterval(next, 5000);
    return () => clearInterval(interval);
  }, [isVisible, next]);

  const t = testimonials[current];

  return (
    <section className="relative py-32 px-4" ref={ref}>
      <div className="section-divider max-w-7xl mx-auto mb-32" />
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20, filter: 'blur(10px)' }}
          animate={isVisible ? { opacity: 1, y: 0, filter: 'blur(0px)' } : {}}
          transition={{ duration: 0.8 }}
          className="text-center mb-20"
        >
          <p className="section-label mb-4">
            Testimonials
          </p>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-[-0.04em] gradient-text">
            What Leaders Say
          </h2>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20, filter: 'blur(10px)' }}
          animate={isVisible ? { opacity: 1, y: 0, filter: 'blur(0px)' } : {}}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="relative"
        >
          <div className="testimonial-border">
            <div className="testimonial-border-inner p-8 md:p-12 min-h-[320px] flex flex-col justify-center">
            <Quote className="w-10 h-10 text-[#6EE7FF]/20 mb-6" />
            <AnimatePresence mode="wait">
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.5 }}
              >
                <blockquote className="text-lg md:text-xl leading-relaxed mb-8 italic card-description">
                  &ldquo;{t.quote}&rdquo;
                </blockquote>
                <div className="flex items-center gap-4">
                  <div className="relative w-12 h-12 rounded-full overflow-hidden border border-foreground/10">
                    <Image src={t.photo} alt={t.author} fill className="object-cover" unoptimized />
                  </div>
                  <div>
                    <p className="text-sm font-semibold card-title">{t.author}</p>
                    <p className="text-xs text-muted-foreground">{t.title}, {t.company}</p>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
            </div>
          </div>

          {/* Dots */}
          <div className="flex justify-center gap-2 mt-8">
            {testimonials.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrent(i)}
                className={`w-2 h-2 rounded-full transition-all duration-300 ${
                  i === current ? 'bg-[#6EE7FF] w-6' : 'bg-foreground/20 hover:bg-foreground/40'
                }`}
              />
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}