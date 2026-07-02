'use client';

import { motion } from 'framer-motion';
import { Camera } from 'lucide-react';
import { galleryItems } from '@/lib/data';
import dynamic from 'next/dynamic';

const InfiniteMenu = dynamic(
  () => import('@/components/ui/InfiniteMenu'),
  { ssr: false }
);

const menuItems = galleryItems.map((item) => ({
  image: item.src.replace('w=800', 'w=900'),
  title: item.alt,
  description: item.event,
}));

export default function GalleryPage() {
  return (
    <div className="min-h-screen">
      {/* ─── Hero ─── */}
      <section className="relative pt-32 pb-8 px-6 overflow-hidden">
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
            Drag to explore our visual journey through the most impactful summits across Africa &amp; the Middle East.
          </p>
        </motion.div>
      </section>

      <div className="section-divider max-w-6xl mx-auto" />

      {/* ─── Instruction ─── */}
      <section className="py-8 px-6 text-center">
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.4, duration: 0.6 }}
          className="text-muted-foreground/60 text-sm uppercase tracking-[0.2em]"
        >
          Click &amp; drag to explore · Release to snap
        </motion.p>
      </section>

      {/* ─── InfiniteMenu 3D Sphere ─── */}
      <section className="relative px-4 pb-20">
        <div className="max-w-6xl mx-auto" style={{ height: '600px', position: 'relative' }}>
          <InfiniteMenu items={menuItems} scale={1.1} />
        </div>
      </section>
    </div>
  );
}