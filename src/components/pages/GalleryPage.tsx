'use client';

import { motion } from 'framer-motion';
import { Camera, ArrowLeft } from 'lucide-react';
import { galleryItems } from '@/lib/data';
import { useNavigation } from '@/store/navigation';
import dynamic from 'next/dynamic';

const InfiniteMenu = dynamic(
  () => import('@/components/ui/InfiniteMenu'),
  { ssr: false },
);

// Prepare items for the 3D sphere – square, grayscale crops
const menuItems = galleryItems.map((item) => ({
  image: item.src.replace('w=800&q=80', 'w=900&h=900&fit=crop&grayscale'),
  link: item.src,
  title: item.alt,
  description: item.event,
}));

export default function GalleryPage() {
  const navigate = useNavigation((s) => s.navigate);

  return (
    <div className="min-h-screen flex flex-col">
      {/* ─── Top bar ─── */}
      <section className="relative pt-28 pb-4 px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-3xl mx-auto"
        >
          <button
            onClick={() => navigate('home')}
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-white transition-colors mb-6 group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            Back to Home
          </button>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1, duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass text-sm text-muted-foreground mb-6"
          >
            <Camera className="w-4 h-4 text-cyan-400" />
            <span>{galleryItems.length} Moments Captured</span>
          </motion.div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight mb-4">
            <span className="gradient-text">Gallery</span>
          </h1>

          <p className="text-muted-foreground text-sm uppercase tracking-[0.2em] mb-2">
            Click &amp; drag to explore &middot; Release to snap
          </p>
        </motion.div>
      </section>

      {/* ─── InfiniteMenu 3D Sphere ─── */}
      <section className="flex-1 px-4 pb-8">
        <div
          className="mx-auto rounded-2xl overflow-hidden border border-white/10 bg-black"
          style={{ height: '70vh', minHeight: '500px', maxHeight: '800px', position: 'relative' }}
        >
          <InfiniteMenu items={menuItems} scale={1.0} />
        </div>
      </section>
    </div>
  );
}