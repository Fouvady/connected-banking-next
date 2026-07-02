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

const items = galleryItems.map((item) => ({
  image: item.src.replace('w=800&q=80', 'w=900&h=900&fit=crop&grayscale'),
  link: item.src,
  title: item.alt,
  description: item.event,
}));

export default function GalleryPage() {
  const navigate = useNavigation((s) => s.navigate);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <section className="relative pt-28 pb-6 px-6 text-center">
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

          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass text-sm text-muted-foreground mb-6">
            <Camera className="w-4 h-4 text-cyan-400" />
            <span>{galleryItems.length} Moments Captured</span>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight mb-4">
            <span className="gradient-text">Gallery</span>
          </h1>

          <p className="text-muted-foreground text-sm uppercase tracking-[0.2em]">
            Click &amp; drag to explore &middot; Release to snap
          </p>
        </motion.div>
      </section>

      {/* InfiniteMenu — exact usage pattern from React Bits */}
      <section className="flex-1 px-4 pb-10">
        <div style={{ height: '600px', position: 'relative' }}>
          <InfiniteMenu items={items} scale={1} />
        </div>
      </section>
    </div>
  );
}