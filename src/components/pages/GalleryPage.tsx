'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronLeft, ChevronRight, Camera, ZoomIn } from 'lucide-react';
import { galleryItems } from '@/lib/data';
import type { GalleryItem } from '@/types';

const categories = ['All', 'Conference', 'Networking', 'Venue', 'Speakers', 'Awards'] as const;
const categoryValues = ['all', 'conference', 'networking', 'venue', 'speakers', 'awards'] as const;

function Lightbox({
  items,
  currentIndex,
  onClose,
  onPrev,
  onNext,
}: {
  items: GalleryItem[];
  currentIndex: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const item = items[currentIndex];

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onPrev();
      if (e.key === 'ArrowRight') onNext();
    };
    window.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handler);
      document.body.style.overflow = '';
    };
  }, [onClose, onPrev, onNext]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="fixed inset-0 z-50 flex items-center justify-center"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-black/90 backdrop-blur-xl" />

      <button
        onClick={(e) => { e.stopPropagation(); onClose(); }}
        className="absolute top-6 right-6 z-10 w-12 h-12 rounded-full glass flex items-center justify-center text-white/60 hover:text-white transition-colors duration-300"
      >
        <X className="w-6 h-6" />
      </button>

      <div className="absolute top-6 left-6 z-10 px-4 py-2 rounded-full glass text-sm text-white/50">
        {currentIndex + 1} / {items.length}
      </div>

      <div className="relative z-10 max-w-5xl w-full mx-6" onClick={(e) => e.stopPropagation()}>
        <button
          onClick={onPrev}
          className="absolute -left-4 md:-left-16 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full glass flex items-center justify-center text-white/60 hover:text-white transition-colors duration-300"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        <button
          onClick={onNext}
          className="absolute -right-4 md:-right-16 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full glass flex items-center justify-center text-white/60 hover:text-white transition-colors duration-300"
        >
          <ChevronRight className="w-6 h-6" />
        </button>

        <motion.div
          key={item.id}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.3 }}
          className="glass rounded-2xl overflow-hidden"
        >
          <div className="relative">
            <img
              src={item.src.replace('w=800', 'w=1400')}
              alt={item.alt}
              className="w-full h-auto max-h-[75vh] object-contain"
            />
          </div>
          <div className="p-4 flex items-center justify-between">
            <div>
              <p className="text-white font-medium">{item.alt}</p>
              <p className="text-white/40 text-sm">{item.event}</p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-medium bg-blue-400/10 text-blue-400 border border-blue-400/20 capitalize">
              {item.category}
            </span>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

export default function GalleryPage() {
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [selectedImage, setSelectedImage] = useState<number | null>(null);

  const filteredItems = useMemo(() => {
    if (activeFilter === 'all') return galleryItems;
    return galleryItems.filter((item) => item.category === activeFilter);
  }, [activeFilter]);

  const openLightbox = useCallback((index: number) => setSelectedImage(index), []);
  const closeLightbox = useCallback(() => setSelectedImage(null), []);
  const prevImage = useCallback(
    () => setSelectedImage((prev) => (prev !== null ? (prev - 1 + filteredItems.length) % filteredItems.length : null)),
    [filteredItems.length]
  );
  const nextImage = useCallback(
    () => setSelectedImage((prev) => (prev !== null ? (prev + 1) % filteredItems.length : null)),
    [filteredItems.length]
  );

  return (
    <div className="min-h-screen">
      {/* ─── Hero ─── */}
      <section className="relative pt-32 pb-16 px-6 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-blue-950/20 via-transparent to-transparent" />
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="relative max-w-5xl mx-auto text-center"
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass text-sm text-muted-foreground mb-8"
          >
            <Camera className="w-4 h-4 text-blue-400" />
            <span>{galleryItems.length} Moments Captured</span>
          </motion.div>
          <h1 className="text-4xl sm:text-5xl md:text-7xl font-bold tracking-tight mb-6">
            <span className="gradient-text">Gallery</span>
          </h1>
          <p className="text-lg sm:text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            A visual journey through our most impactful summits, networking sessions, and celebrations.
          </p>
        </motion.div>
      </section>

      <div className="section-divider max-w-6xl mx-auto" />

      {/* ─── Filter Tabs ─── */}
      <section className="py-8 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-wrap gap-2 justify-center">
            {categories.map((cat, i) => (
              <button
                key={cat}
                onClick={() => setActiveFilter(categoryValues[i])}
                className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-300 ${
                  activeFilter === categoryValues[i]
                    ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                    : 'glass text-muted-foreground hover:text-foreground/80 hover:bg-foreground/5'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Masonry Grid ─── */}
      <section className="pb-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="masonry-grid">
            <AnimatePresence mode="popLayout">
              {filteredItems.map((item, i) => (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{
                    delay: i * 0.05,
                    duration: 0.5,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="group cursor-pointer relative rounded-2xl overflow-hidden"
                  onClick={() => openLightbox(i)}
                >
                  <img
                    src={item.src}
                    alt={item.alt}
                    className="w-full h-auto block transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-colors duration-500 flex items-center justify-center">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <div className="w-14 h-14 rounded-full glass-strong flex items-center justify-center">
                        <ZoomIn className="w-6 h-6 text-white" />
                      </div>
                    </div>
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <p className="text-white text-sm font-medium">{item.alt}</p>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-white/50 text-xs">{item.event}</span>
                      <span className="text-blue-400 text-xs capitalize">{item.category}</span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {filteredItems.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-20"
            >
              <Camera className="w-12 h-12 text-muted-foreground/20 mx-auto mb-4" />
              <p className="text-muted-foreground/50 text-lg">No images in this category.</p>
            </motion.div>
          )}
        </div>
      </section>

      {/* ─── Lightbox ─── */}
      <AnimatePresence>
        {selectedImage !== null && (
          <Lightbox
            items={filteredItems}
            currentIndex={selectedImage}
            onClose={closeLightbox}
            onPrev={prevImage}
            onNext={nextImage}
          />
        )}
      </AnimatePresence>
    </div>
  );
}