'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import { X, ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { galleryItems } from '@/lib/data';
import { useNavigation } from '@/store/navigation';
import { useScrollReveal } from '@/hooks/use-animations';

export default function Gallery() {
  const [selected, setSelected] = useState<string | null>(null);
  const navigate = useNavigation((s) => s.navigate);
  const { ref, isVisible } = useScrollReveal(0.1);

  const selectedIdx = galleryItems.findIndex((g) => g.id === selected);
  const prev = () => {
    if (selectedIdx > 0) setSelected(galleryItems[selectedIdx - 1].id);
    else setSelected(galleryItems[galleryItems.length - 1].id);
  };
  const next = () => {
    if (selectedIdx < galleryItems.length - 1) setSelected(galleryItems[selectedIdx + 1].id);
    else setSelected(galleryItems[0].id);
  };

  return (
    <section className="relative py-32 px-4" ref={ref}>
      <div className="section-divider max-w-7xl mx-auto mb-32" />
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={isVisible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8 }}
          className="text-center mb-20"
        >
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-4">
            Relive The Moments
          </p>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-extralight gradient-text mb-6">
            Gallery
          </h2>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            Moments from our past events across the region
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={isVisible ? { opacity: 1 } : {}}
          transition={{ duration: 0.8, delay: 0.3 }}
        >
          <div className="masonry-grid">
            {galleryItems.slice(0, 9).map((item, i) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                animate={isVisible ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.5, delay: i * 0.08 }}
                whileHover={{ scale: 1.02 }}
                onClick={() => setSelected(item.id)}
                className="group relative rounded-xl overflow-hidden cursor-pointer"
              >
                <div className="relative" style={{ aspectRatio: `${item.width}/${item.height}` }}>
                  <Image
                    src={item.src}
                    alt={item.alt}
                    fill
                    className="object-cover transition-transform duration-700 group-hover:scale-110"
                    unoptimized
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors duration-500" />
                  <div className="absolute bottom-0 left-0 right-0 p-4 translate-y-full group-hover:translate-y-0 transition-transform duration-500">
                    <p className="text-sm font-medium text-white">{item.event}</p>
                    <p className="text-xs text-white/60 capitalize">{item.category}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={isVisible ? { opacity: 1 } : {}}
          transition={{ delay: 1 }}
          className="text-center mt-12"
        >
          <button
            onClick={() => navigate('gallery')}
            className="btn-luxury inline-flex items-center gap-2 px-8 py-3"
          >
            View All
            <ArrowRight className="w-4 h-4" />
          </button>
        </motion.div>
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4"
            onClick={() => setSelected(null)}
          >
            <button
              onClick={() => setSelected(null)}
              className="absolute top-6 right-6 w-10 h-10 rounded-full glass flex items-center justify-center hover:bg-white/10 transition-colors z-10"
            >
              <X className="w-5 h-5" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); prev(); }}
              className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full glass flex items-center justify-center hover:bg-white/10 transition-colors z-10"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); next(); }}
              className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full glass flex items-center justify-center hover:bg-white/10 transition-colors z-10"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <motion.div
              key={selected}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.3 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-5xl w-full max-h-[85vh]"
            >
              <Image
                src={galleryItems[selectedIdx].src}
                alt={galleryItems[selectedIdx].alt}
                width={1200}
                height={800}
                className="w-full h-full object-contain rounded-xl"
                unoptimized
              />
              <div className="absolute bottom-4 left-4 right-4 text-center">
                <p className="text-sm text-white/70">{galleryItems[selectedIdx].event}</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}